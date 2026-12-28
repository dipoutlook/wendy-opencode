import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { getSupabaseClient } from "../lib/supabase";

type AdminTab = "overview" | "orders" | "catalog" | "messages" | "settings" | "audit";
type Product = {
  id: string;
  slug: string;
  name: string;
  product_type: "cake" | "pastry" | "snack_box";
  category: string;
  image_url: string | null;
  pricing_class: "options" | "unit" | "quote";
  starting_price_cents: number | null;
  price_options: { size: string; price_cents: number; serves?: number | null }[];
  min_quantity: number;
  lead_time_days: number;
  is_active: boolean;
};
type Order = {
  id: string;
  order_number: number;
  customer_name: string;
  customer_email: string;
  order_type: "cake" | "pastry" | "snack_box";
  order_status: string;
  payment_status: string;
  total_cents: number;
  amount_due_now_cents: number;
  balance_due_cents: number;
  requested_date: string;
  created_at: string;
};
type ContactMessage = {
  id: string;
  customer_name: string;
  customer_email: string;
  message: string;
  status: string;
  created_at: string;
};
type AuditEntry = {
  id: number;
  action: string;
  entity_table: string;
  entity_id: string | null;
  created_at: string;
};
type StoreSetting = { key: string; value: unknown; is_public: boolean };
type ProductFormState = {
  id?: string;
  slug: string;
  name: string;
  product_type: Product["product_type"];
  category: string;
  image_url: string;
  image_file: File | null;
  starting_price: string;
  price_options: string;
  min_quantity: string;
  lead_time_days: string;
  is_active: boolean;
};

const tabs: { id: AdminTab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "orders", label: "Orders" },
  { id: "catalog", label: "Products & pricing" },
  { id: "messages", label: "Messages" },
  { id: "settings", label: "Store settings" },
  { id: "audit", label: "Audit log" },
];

const currency = new Intl.NumberFormat("en-CA", {
  style: "currency",
  currency: "CAD",
});

function money(cents: number) {
  return currency.format(cents / 100);
}

function newProductForm(): ProductFormState {
  return {
    slug: "",
    name: "",
    product_type: "cake",
    category: "",
    image_url: "",
    image_file: null,
    starting_price: "",
    price_options: "[]",
    min_quantity: "1",
    lead_time_days: "3",
    is_active: true,
  };
}

export function App() {
  const client = getSupabaseClient();
  const [session, setSession] = useState<Session | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [authorized, setAuthorized] = useState(false);
  const [tab, setTab] = useState<AdminTab>("overview");
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [settings, setSettings] = useState<StoreSetting[]>([]);
  const [audit, setAudit] = useState<AuditEntry[]>([]);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [productForm, setProductForm] = useState<ProductFormState | null>(null);

  const loadData = useCallback(async () => {
    if (!client || !authorized) return;
    setBusy(true);
    setError("");

    const [productResult, orderResult, messageResult, settingsResult, auditResult] =
      await Promise.all([
        client.from("products").select("*").order("sort_order"),
        client
          .from("orders")
          .select(
            "id,order_number,customer_name,customer_email,order_type,order_status,payment_status,total_cents,amount_due_now_cents,balance_due_cents,requested_date,created_at",
          )
          .order("created_at", { ascending: false })
          .limit(100),
        client
          .from("contact_messages")
          .select("id,customer_name,customer_email,message,status,created_at")
          .order("created_at", { ascending: false })
          .limit(100),
        client.from("store_settings").select("key,value,is_public").order("key"),
        client
          .from("admin_audit_log")
          .select("id,action,entity_table,entity_id,created_at")
          .order("created_at", { ascending: false })
          .limit(100),
      ]);

    const failure = [
      productResult.error,
      orderResult.error,
      messageResult.error,
      settingsResult.error,
      auditResult.error,
    ].find(Boolean);
    if (failure) {
      setError(failure.message);
      setBusy(false);
      return;
    }

    setProducts((productResult.data ?? []) as Product[]);
    setOrders((orderResult.data ?? []) as Order[]);
    setMessages((messageResult.data ?? []) as ContactMessage[]);
    setSettings((settingsResult.data ?? []) as StoreSetting[]);
    setAudit((auditResult.data ?? []) as AuditEntry[]);
    setBusy(false);
  }, [authorized, client]);

  useEffect(() => {
    if (!client) {
      setAuthChecked(true);
      return;
    }

    void client.auth.getSession().then(({ data, error: sessionError }) => {
      if (sessionError) setError(sessionError.message);
      setSession(data.session);
      setAuthChecked(true);
    });

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setAuthorized(false);
      setError("");
      setNotice("");
    });

    return () => subscription.unsubscribe();
  }, [client]);

  useEffect(() => {
    if (!client || !session) {
      setAuthorized(false);
      return;
    }

    let active = true;
    void client.rpc("is_admin").then(({ data, error: roleError }) => {
      if (!active) return;
      if (roleError) {
        setError(roleError.message);
        setAuthorized(false);
        return;
      }
      setAuthorized(data === true);
      if (data !== true) setError("This account is not authorized for the admin dashboard.");
    });

    return () => {
      active = false;
    };
  }, [client, session]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!client) return;
    setBusy(true);
    setError("");
    const values = new FormData(event.currentTarget);
    const { error: signInError } = await client.auth.signInWithPassword({
      email: String(values.get("email") ?? "").trim(),
      password: String(values.get("password") ?? ""),
    });
    if (signInError) setError(signInError.message);
    setBusy(false);
  }

  async function signOut() {
    if (!client) return;
    const { error: signOutError } = await client.auth.signOut();
    if (signOutError) setError(signOutError.message);
  }

  async function updateOrder(id: string, value: string) {
    if (!client) return;
    setBusy(true);
    setError("");
    const { error: updateError } = await client.rpc("admin_set_order_status", {
      p_order_id: id,
      p_order_status: value,
    });
    if (updateError) setError(updateError.message);
    else {
      setNotice("Order updated.");
      await loadData();
    }
    setBusy(false);
  }

  async function reconcileEtransfer(order: Order) {
    if (!client) return;
    const amount =
      order.payment_status === "partially_paid"
        ? order.balance_due_cents
        : order.amount_due_now_cents;
    const reference = window.prompt(
      `Verified e-Transfer amount: ${money(amount)}. Enter the transfer reference.`,
    );
    if (!reference?.trim()) return;

    setBusy(true);
    setError("");
    const { error: reconcileError } = await client.rpc("admin_record_etransfer_payment", {
      p_order_id: order.id,
      p_amount_cents: amount,
      p_provider_reference: reference.trim(),
    });
    if (reconcileError) setError(reconcileError.message);
    else {
      setNotice("Verified e-Transfer recorded.");
      await loadData();
    }
    setBusy(false);
  }

  async function updateMessage(id: string, status: string) {
    if (!client) return;
    setBusy(true);
    setError("");
    const { error: updateError } = await client
      .from("contact_messages")
      .update({ status })
      .eq("id", id);
    if (updateError) setError(updateError.message);
    else {
      setNotice("Message status updated.");
      await loadData();
    }
    setBusy(false);
  }

  async function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!client || !productForm) return;
    setError("");
    let options: Product["price_options"];
    try {
      const parsed: unknown = JSON.parse(productForm.price_options);
      if (!Array.isArray(parsed)) throw new Error("Price options must be a JSON array.");
      options = parsed as Product["price_options"];
      if (
        options.some(
          (option) =>
            !option.size || !Number.isInteger(option.price_cents) || option.price_cents < 0,
        )
      ) {
        throw new Error("Each price option needs a size and a non-negative integer price_cents.");
      }
    } catch (parseError) {
      setError(parseError instanceof Error ? parseError.message : "Invalid price options JSON.");
      return;
    }

    const dollars = productForm.starting_price.trim();
    const startingPriceCents = dollars ? Math.round(Number(dollars) * 100) : null;
    if (
      startingPriceCents !== null &&
      (!Number.isFinite(startingPriceCents) || startingPriceCents < 0)
    ) {
      setError("Starting price must be a valid non-negative amount.");
      return;
    }

    const payload = {
      slug: productForm.slug.trim(),
      name: productForm.name.trim(),
      product_type: productForm.product_type,
      category: productForm.category.trim(),
      image_url: productForm.image_url.trim() || null,
      pricing_class: productForm.product_type === "cake" ? "options" : "unit",
      starting_price_cents: startingPriceCents,
      price_options: options,
      min_quantity: Math.max(1, Number.parseInt(productForm.min_quantity, 10) || 1),
      lead_time_days: Math.max(0, Number.parseInt(productForm.lead_time_days, 10) || 0),
      is_active: productForm.is_active,
    };
    if (!payload.slug || !payload.name) {
      setError("Product name and slug are required.");
      return;
    }

    setBusy(true);
    let uploadedPath: string | null = null;
    if (productForm.image_file) {
      const file = productForm.image_file;
      const extensions: Record<string, string> = {
        "image/avif": "avif",
        "image/jpeg": "jpg",
        "image/png": "png",
        "image/webp": "webp",
      };
      const extension = extensions[file.type];
      if (!extension || file.size > 5 * 1024 * 1024) {
        setError("Choose a JPEG, PNG, WebP, or AVIF image no larger than 5 MB.");
        setBusy(false);
        return;
      }

      uploadedPath = `${payload.slug}/${crypto.randomUUID()}.${extension}`;
      const { error: uploadError } = await client.storage
        .from("product-images")
        .upload(uploadedPath, file, { contentType: file.type, cacheControl: "3600" });
      if (uploadError) {
        setError(`Image upload failed: ${uploadError.message}`);
        setBusy(false);
        return;
      }
      payload.image_url = client.storage
        .from("product-images")
        .getPublicUrl(uploadedPath).data.publicUrl;
    }

    const query = productForm.id
      ? client.from("products").update(payload).eq("id", productForm.id)
      : client.from("products").insert(payload);
    const { error: saveError } = await query;
    if (saveError) {
      if (uploadedPath) {
        const { error: cleanupError } = await client.storage
          .from("product-images")
          .remove([uploadedPath]);
        setError(
          cleanupError
            ? `${saveError.message} Image cleanup also failed: ${cleanupError.message}`
            : saveError.message,
        );
      } else {
        setError(saveError.message);
      }
      setBusy(false);
      return;
    }
    setProductForm(null);
    setNotice("Product saved.");
    await loadData();
    setBusy(false);
  }

  async function updateSetting(setting: StoreSetting) {
    if (!client) return;
    setBusy(true);
    setError("");
    const { error: updateError } = await client
      .from("store_settings")
      .update({ value: setting.value, is_public: setting.is_public })
      .eq("key", setting.key);
    if (updateError) setError(updateError.message);
    else setNotice(`Saved ${setting.key}.`);
    setBusy(false);
  }

  const unpaidOrders = useMemo(
    () =>
      orders.filter(
        (order) => order.payment_status !== "paid" && order.order_status !== "cancelled",
      ).length,
    [orders],
  );

  if (!client) {
    return (
      <Shell>
        <NoticeCard title="Supabase is not configured">
          Set <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> in the
          deployment environment to use the admin dashboard. Never use a service-role key here.
        </NoticeCard>
      </Shell>
    );
  }

  if (!authChecked) return <Shell>Checking admin session...</Shell>;
  if (!session) {
    return (
      <Shell>
        <div className="admin-card mx-auto max-w-md p-8">
          <a className="text-sm font-semibold text-bakehouse-berry" href="/">
            Wendy's Bakehouse
          </a>
          <h1 className="mt-5 font-display text-3xl font-semibold">Admin sign in</h1>
          <p className="mt-2 text-sm text-stone-600">
            Sign in with an account provisioned by the administrator.
          </p>
          <form className="mt-6 space-y-4" onSubmit={(event) => void signIn(event)}>
            <label className="block text-sm font-medium">
              Email
              <input
                className="admin-input mt-1"
                type="email"
                name="email"
                autoComplete="username"
                required
              />
            </label>
            <label className="block text-sm font-medium">
              Password
              <input
                className="admin-input mt-1"
                type="password"
                name="password"
                autoComplete="current-password"
                required
              />
            </label>
            <button className="admin-button w-full px-4 py-3" disabled={busy} type="submit">
              {busy ? "Signing in..." : "Sign in"}
            </button>
          </form>
          <Feedback error={error} notice={notice} />
        </div>
      </Shell>
    );
  }

  if (!authorized) {
    return (
      <Shell>
        <NoticeCard title="Admin access required">
          {error || "Checking administrator access..."}
          <button
            className="admin-button mt-5 px-4 py-2"
            onClick={() => void signOut()}
            type="button"
          >
            Sign out
          </button>
        </NoticeCard>
      </Shell>
    );
  }

  return (
    <div className="admin-shell">
      <header className="border-b border-rose-100 bg-white/80">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-8">
          <div>
            <a className="font-display text-xl font-semibold text-bakehouse-berry" href="/">
              Wendy's Bakehouse
            </a>
            <p className="text-xs tracking-wide text-stone-500">COMMERCE ADMIN</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-stone-600 sm:inline">{session.user.email}</span>
            <button
              className="rounded-xl border border-rose-200 px-3 py-2 text-sm"
              onClick={() => void signOut()}
              type="button"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-8 lg:grid-cols-[220px_1fr]">
        <nav className="flex gap-2 overflow-x-auto lg:flex-col" aria-label="Admin sections">
          {tabs.map((item) => (
            <button
              aria-current={tab === item.id ? "page" : undefined}
              className={`shrink-0 rounded-xl px-4 py-3 text-left text-sm font-medium transition ${
                tab === item.id
                  ? "bg-bakehouse-berry text-white"
                  : "text-stone-600 hover:bg-rose-50"
              }`}
              key={item.id}
              onClick={() => setTab(item.id)}
              type="button"
            >
              {item.label}
            </button>
          ))}
        </nav>
        <main className="min-w-0">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-3xl font-semibold">
                {tabs.find((item) => item.id === tab)?.label}
              </h1>
              <p className="mt-1 text-sm text-stone-500">
                Manage bakery operations and customer orders.
              </p>
            </div>
            <button
              className="rounded-xl border border-rose-200 px-4 py-2 text-sm"
              onClick={() => void loadData()}
              type="button"
            >
              Refresh
            </button>
          </div>
          <Feedback error={error} notice={notice} />
          {busy && <p className="mb-3 text-sm text-stone-500">Saving or loading…</p>}
          {tab === "overview" && (
            <Overview orders={orders} products={products} unpaid={unpaidOrders} />
          )}
          {tab === "orders" && (
            <OrdersView orders={orders} onUpdate={updateOrder} onReconcile={reconcileEtransfer} />
          )}
          {tab === "catalog" && (
            <CatalogView
              products={products}
              form={productForm}
              setForm={setProductForm}
              onSubmit={saveProduct}
            />
          )}
          {tab === "messages" && <MessagesView messages={messages} onUpdate={updateMessage} />}
          {tab === "settings" && <SettingsView settings={settings} onUpdate={updateSetting} />}
          {tab === "audit" && <AuditView entries={audit} />}
        </main>
      </div>
    </div>
  );
}

function Shell({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <main className="admin-shell grid min-h-screen place-items-center px-4 py-10">
      <div className="w-full">{children}</div>
    </main>
  );
}

function NoticeCard({ title, children }: Readonly<{ title: string; children: ReactNode }>) {
  return (
    <section className="admin-card mx-auto max-w-xl p-8">
      <h1 className="font-display text-3xl font-semibold">{title}</h1>
      <div className="mt-3 text-sm leading-6 text-stone-600">{children}</div>
    </section>
  );
}

function Feedback({ error, notice }: Readonly<{ error: string; notice: string }>) {
  if (!error && !notice) return null;
  return (
    <p
      className={`my-3 rounded-xl px-4 py-3 text-sm ${error ? "bg-red-50 text-red-800" : "bg-green-50 text-green-800"}`}
      role="status"
    >
      {error || notice}
    </p>
  );
}

function Overview({
  orders,
  products,
  unpaid,
}: {
  orders: Order[];
  products: Product[];
  unpaid: number;
}) {
  const revenue = orders.reduce(
    (total, order) => total + (order.payment_status === "paid" ? order.total_cents : 0),
    0,
  );
  const recentOrders = orders.slice(0, 6);
  const cards = [
    { title: "Orders", value: orders.length.toString() },
    { title: "Awaiting payment", value: unpaid.toString() },
    {
      title: "Active products",
      value: products.filter((product) => product.is_active).length.toString(),
    },
    { title: "Paid order value", value: money(revenue) },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <article className="admin-card p-5" key={card.title}>
            <p className="text-sm text-stone-500">{card.title}</p>
            <p className="mt-2 font-display text-3xl font-semibold text-bakehouse-berry">
              {card.value}
            </p>
          </article>
        ))}
      </div>
      <section className="admin-card overflow-hidden">
        <h2 className="border-b border-rose-100 px-5 py-4 font-semibold">Recent orders</h2>
        <OrdersTable orders={recentOrders} />
      </section>
    </div>
  );
}

function OrdersView({
  orders,
  onUpdate,
  onReconcile,
}: {
  orders: Order[];
  onUpdate: (id: string, value: string) => Promise<void>;
  onReconcile: (order: Order) => Promise<void>;
}) {
  const [search, setSearch] = useState("");
  const filtered = orders.filter((order) =>
    `${order.order_number} ${order.customer_name} ${order.customer_email}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );
  return (
    <section className="admin-card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rose-100 p-4">
        <h2 className="font-semibold">Order queue</h2>
        <input
          className="admin-input max-w-sm"
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search name, email, order number"
          value={search}
        />
      </div>
      <OrdersTable orders={filtered} onUpdate={onUpdate} onReconcile={onReconcile} />
    </section>
  );
}

function OrdersTable({
  orders,
  onUpdate,
  onReconcile,
}: {
  orders: Order[];
  onUpdate?: (id: string, value: string) => Promise<void>;
  onReconcile?: (order: Order) => Promise<void>;
}) {
  if (!orders.length) return <p className="p-6 text-sm text-stone-500">No orders yet.</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[780px] text-left text-sm">
        <thead className="bg-rose-50/70 text-xs uppercase tracking-wide text-stone-500">
          <tr>
            {["Order", "Customer", "Date", "Total / due", "Payment", "Fulfillment"].map((item) => (
              <th className="px-4 py-3" key={item}>
                {item}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-rose-100">
          {orders.map((order) => (
            <tr key={order.id}>
              <td className="px-4 py-3 font-semibold">
                #{order.order_number}
                <span className="block text-xs font-normal text-stone-500">{order.order_type}</span>
              </td>
              <td className="px-4 py-3">
                {order.customer_name}
                <span className="block text-xs text-stone-500">{order.customer_email}</span>
              </td>
              <td className="px-4 py-3">{order.requested_date}</td>
              <td className="px-4 py-3">
                {money(order.total_cents)}
                <span className="block text-xs text-stone-500">
                  Due now {money(order.amount_due_now_cents)} / balance{" "}
                  {money(order.balance_due_cents)}
                </span>
              </td>
              <td className="px-4 py-3">
                <span className="block">{order.payment_status}</span>
                {onReconcile &&
                  order.payment_status !== "paid" &&
                  order.payment_status !== "refunded" && (
                    <button
                      className="mt-1 text-xs font-semibold text-bakehouse-berry underline"
                      onClick={() => void onReconcile(order)}
                      type="button"
                    >
                      Record verified e-Transfer
                    </button>
                  )}
              </td>
              <td className="px-4 py-3">
                {onUpdate ? (
                  <select
                    className="admin-input min-w-36"
                    value={order.order_status}
                    onChange={(event) => void onUpdate(order.id, event.target.value)}
                  >
                    {[
                      "pending_payment",
                      "confirmed",
                      "in_production",
                      "ready",
                      "completed",
                      "cancelled",
                    ].map((status) => (
                      <option key={status}>{status}</option>
                    ))}
                  </select>
                ) : (
                  order.order_status
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function CatalogView({
  products,
  form,
  setForm,
  onSubmit,
}: {
  products: Product[];
  form: ProductFormState | null;
  setForm: (form: ProductFormState | null) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  function edit(product: Product) {
    setForm({
      id: product.id,
      slug: product.slug,
      name: product.name,
      product_type: product.product_type,
      category: product.category,
      image_url: product.image_url ?? "",
      image_file: null,
      starting_price:
        product.starting_price_cents === null
          ? ""
          : (product.starting_price_cents / 100).toFixed(2),
      price_options: JSON.stringify(product.price_options, null, 2),
      min_quantity: String(product.min_quantity),
      lead_time_days: String(product.lead_time_days),
      is_active: product.is_active,
    });
  }

  return (
    <div className="space-y-5">
      <section className="admin-card p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-semibold">{form?.id ? "Edit product" : "Add a product"}</h2>
          {form && (
            <button
              className="text-sm text-bakehouse-berry"
              onClick={() => setForm(null)}
              type="button"
            >
              Close
            </button>
          )}
        </div>
        {form ? (
          <form className="mt-4 grid gap-3 md:grid-cols-2" onSubmit={onSubmit}>
            <input
              className="admin-input"
              placeholder="Product name"
              required
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
            />
            <input
              className="admin-input"
              placeholder="URL slug"
              required
              value={form.slug}
              onChange={(event) => setForm({ ...form, slug: event.target.value })}
            />
            <input
              className="admin-input"
              placeholder="Category"
              value={form.category}
              onChange={(event) => setForm({ ...form, category: event.target.value })}
            />
            <input
              className="admin-input"
              placeholder="Image URL (optional)"
              type="url"
              value={form.image_url}
              onChange={(event) => setForm({ ...form, image_url: event.target.value })}
            />
            <label className="text-sm">
              Or upload an image (JPEG, PNG, WebP, AVIF; max 5 MB)
              <input
                accept="image/avif,image/jpeg,image/png,image/webp"
                className="admin-input mt-1"
                type="file"
                onChange={(event) =>
                  setForm({ ...form, image_file: event.target.files?.[0] ?? null })
                }
              />
            </label>
            <select
              className="admin-input"
              value={form.product_type}
              onChange={(event) =>
                setForm({ ...form, product_type: event.target.value as Product["product_type"] })
              }
            >
              <option value="cake">Cake</option>
              <option value="pastry">Pastry</option>
              <option value="snack_box">Snack box</option>
            </select>
            <input
              className="admin-input"
              min="0"
              placeholder="Starting price (CAD)"
              step="0.01"
              type="number"
              value={form.starting_price}
              onChange={(event) => setForm({ ...form, starting_price: event.target.value })}
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                className="admin-input"
                min="1"
                placeholder="Minimum quantity"
                type="number"
                value={form.min_quantity}
                onChange={(event) => setForm({ ...form, min_quantity: event.target.value })}
              />
              <input
                className="admin-input"
                min="0"
                placeholder="Lead time (days)"
                type="number"
                value={form.lead_time_days}
                onChange={(event) => setForm({ ...form, lead_time_days: event.target.value })}
              />
            </div>
            <label className="text-sm md:col-span-2">
              Price options JSON (integer cents)
              <textarea
                className="admin-input mt-1 min-h-32 font-mono text-xs"
                value={form.price_options}
                onChange={(event) => setForm({ ...form, price_options: event.target.value })}
              />
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                checked={form.is_active}
                type="checkbox"
                onChange={(event) => setForm({ ...form, is_active: event.target.checked })}
              />{" "}
              Active on storefront
            </label>
            <div className="md:col-span-2">
              <button className="admin-button px-5 py-2.5" type="submit">
                Save product
              </button>
            </div>
          </form>
        ) : (
          <button
            className="admin-button mt-4 px-4 py-2.5"
            onClick={() => setForm(newProductForm())}
            type="button"
          >
            Add product
          </button>
        )}
      </section>
      <section className="admin-card overflow-hidden">
        <h2 className="border-b border-rose-100 px-5 py-4 font-semibold">
          Product catalogue ({products.length})
        </h2>
        <div className="divide-y divide-rose-100">
          {products.map((product) => (
            <div
              className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"
              key={product.id}
            >
              <div>
                <p className="font-medium">{product.name}</p>
                <p className="text-xs text-stone-500">
                  {product.product_type} · {product.category} ·{" "}
                  {product.is_active ? "Active" : "Hidden"}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-sm">
                  {product.starting_price_cents === null
                    ? "Quote"
                    : money(product.starting_price_cents)}
                </span>
                <button
                  className="rounded-lg border border-rose-200 px-3 py-1.5 text-sm"
                  onClick={() => edit(product)}
                  type="button"
                >
                  Edit
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function MessagesView({
  messages,
  onUpdate,
}: {
  messages: ContactMessage[];
  onUpdate: (id: string, status: string) => Promise<void>;
}) {
  if (!messages.length) return <NoticeCard title="Customer messages">No messages yet.</NoticeCard>;
  return (
    <div className="space-y-3">
      {messages.map((message) => (
        <article className="admin-card p-5" key={message.id}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-semibold">{message.customer_name}</h2>
              <a className="text-sm text-bakehouse-berry" href={`mailto:${message.customer_email}`}>
                {message.customer_email}
              </a>
            </div>
            <select
              className="admin-input max-w-40"
              value={message.status}
              onChange={(event) => void onUpdate(message.id, event.target.value)}
            >
              {["unread", "read", "replied", "archived"].map((status) => (
                <option key={status}>{status}</option>
              ))}
            </select>
          </div>
          <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-stone-700">
            {message.message}
          </p>
        </article>
      ))}
    </div>
  );
}

function SettingsView({
  settings,
  onUpdate,
}: {
  settings: StoreSetting[];
  onUpdate: (setting: StoreSetting) => Promise<void>;
}) {
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  return (
    <div className="space-y-3">
      {settings.map((setting) => {
        const value = drafts[setting.key] ?? JSON.stringify(setting.value, null, 2);
        return (
          <section className="admin-card p-5" key={setting.key}>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-semibold">{setting.key}</h2>
              <label className="flex items-center gap-2 text-sm">
                <input
                  checked={setting.is_public}
                  type="checkbox"
                  onChange={(event) =>
                    void onUpdate({ ...setting, is_public: event.target.checked })
                  }
                />{" "}
                Public
              </label>
            </div>
            <textarea
              className="admin-input min-h-28 font-mono text-xs"
              value={value}
              onChange={(event) => setDrafts({ ...drafts, [setting.key]: event.target.value })}
            />
            <button
              className="admin-button mt-3 px-4 py-2"
              onClick={() => {
                try {
                  void onUpdate({ ...setting, value: JSON.parse(value) as unknown });
                  setDrafts({ ...drafts, [setting.key]: value });
                } catch {
                  window.alert("Settings value must be valid JSON.");
                }
              }}
              type="button"
            >
              Save setting
            </button>
          </section>
        );
      })}
    </div>
  );
}

function AuditView({ entries }: { entries: AuditEntry[] }) {
  return (
    <section className="admin-card overflow-hidden">
      <h2 className="border-b border-rose-100 px-5 py-4 font-semibold">Recent admin activity</h2>
      {entries.length ? (
        <div className="divide-y divide-rose-100">
          {entries.map((entry) => (
            <div className="flex flex-wrap justify-between gap-2 px-5 py-3 text-sm" key={entry.id}>
              <span>
                {entry.action} · {entry.entity_table} · {entry.entity_id ?? "record"}
              </span>
              <time className="text-stone-500">{new Date(entry.created_at).toLocaleString()}</time>
            </div>
          ))}
        </div>
      ) : (
        <p className="p-5 text-sm text-stone-500">No audit entries yet.</p>
      )}
    </section>
  );
}
