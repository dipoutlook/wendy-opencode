// Change values only. "red" adds extraRed (strong colour trim), "colour" adds extraColour (strong colour all over).
// "add" is an extra charge in dollars for one cake, like bought toppers.
// "show" is the size a cake opens on.
// Keep this as strict JSON after the = sign.
// "times" are your pickup and delivery hours. "closed" are dates you cannot take, like ["2027-01-15","2027-02-03"].
window.PRICES = {
 "sizes": [
  "6 inch, 2 layers",
  "8 inch, 2 layers",
  "6 inch, 3 layers",
  "8 inch, 3 layers",
  "10 inch, 2 layers",
  "10 inch, 3 layers",
  "10 inch, 1 layer",
  "8 inch, 1 layer",
  "6 inch, 4 layers",
  "8 inch, 4 layers"
 ],
 "base": [
  130,
  180,
  180,
  250,
  280,
  350,
  150,
  100,
  230,
  320
 ],
 "heartSizes": [
  "6 inch, 2 layers",
  "8 inch, 2 layers"
 ],
 "serves": {
  "6 inch, 2 layers": 12,
  "6 inch, 3 layers": 18,
  "8 inch, 2 layers": 22,
  "8 inch, 3 layers": 32,
  "10 inch, 2 layers": 35,
  "10 inch, 3 layers": 50,
  "10 inch, 1 layer": 18,
  "8 inch, 1 layer": 11,
  "6 inch, 4 layers": 24,
  "8 inch, 4 layers": 42
 },
 "heartServes": {
  "6 inch, 2 layers": 10,
  "8 inch, 2 layers": 18
 },
 "extraDecor": 20,
 "extraRed": 10,
 "cup": {
  "6": 35,
  "12": 60,
  "24": 108
 },
 "delivery": {
  "15": 25,
  "20": 30,
  "25": 35,
  "30": 40,
  "35": 45,
  "40": 55,
  "45": 60,
  "50": 65
 },
 "cakes": {
  "Cream and flowers fiftieth": {
   "type": "std",
   "decor": 1
  },
  "Royal blue fiftieth": {
   "type": "std",
   "decor": 1,
   "colour": 1
  },
  "Royal blue and gold, two tiers": {
   "type": "ask"
  },
  "Pink and gold spheres": {
   "type": "std",
   "decor": 1
  },
  "Golden roses": {
   "type": "std",
   "decor": 1
  },
  "Tall cream and berry": {
   "type": "std",
   "decor": 1
  },
  "Pink bows and hearts": {
   "type": "std"
  },
  "Pink palm fortieth": {
   "type": "std",
   "decor": 1
  },
  "Tuxedo fortieth": {
   "type": "std"
  },
  "Silver car theme": {
   "type": "std",
   "decor": 1
  },
  "Fashion girl": {
   "type": "std"
  },
  "Beach holiday": {
   "type": "std"
  },
  "Sweet sixteen crown, two tiers": {
   "type": "ask"
  },
  "Yellow flowers and macarons": {
   "type": "std",
   "decor": 1
  },
  "Rosette sheet cake": {
   "type": "ask"
  },
  "Picture sheet cake": {
   "type": "ask"
  },
  "Spider hero": {
   "type": "std",
   "red": 1
  },
  "Race car": {
   "type": "std",
   "colour": 1
  },
  "Baby first birthday": {
   "type": "std"
  },
  "Gold coin birthday": {
   "type": "std",
   "show": "10 inch, 1 layer"
  },
  "Picture celebration": {
   "type": "std",
   "show": "10 inch, 1 layer",
   "note": "Tell us your message and picture, and send the photo on WhatsApp."
  },
  "Birthday month celebrants": {
   "type": "std",
   "show": "10 inch, 1 layer",
   "note": "Tell us your message and picture, and send the photo on WhatsApp."
  },
  "Ice princess doll": {
   "type": "fixed",
   "size": "7 inch doll cake, about 6 inches tall",
   "price": 190,
   "serves": 14
  },
  "Green dinosaur": {
   "type": "std"
  },
  "Purple pop star": {
   "type": "std",
   "decor": 1
  },
  "Pastel ribbons": {
   "type": "std",
   "decor": 1
  },
  "Pokemon trainer": {
   "type": "std"
  },
  "Grizzy and the Lemmings": {
   "type": "std"
  },
  "Pink troll and butterflies": {
   "type": "std",
   "decor": 1
  },
  "Hot Wheels racers": {
   "type": "std",
   "colour": 1
  },
  "Wild one safari": {
   "type": "std",
   "add": 35,
   "note": "Includes 3D animal toppers. Cardstock toppers are at the regular price: ask on WhatsApp."
  },
  "Lion cub jungle": {
   "type": "std"
  },
  "Baby shark": {
   "type": "std"
  },
  "Ladybug in Paris": {
   "type": "std",
   "red": 1
  },
  "Makeup glam": {
   "type": "std"
  },
  "Pink butterflies": {
   "type": "std"
  },
  "Lilac butterflies": {
   "type": "std",
   "decor": 1
  },
  "Red ribbon heart": {
   "type": "heart",
   "prices": [
    180,
    230
   ]
  },
  "Classic red heart": {
   "type": "heart",
   "prices": [
    180,
    230
   ]
  },
  "Leopard print heart": {
   "type": "heart",
   "prices": [
    180,
    220
   ]
  },
  "Green ribbon heart": {
   "type": "heart",
   "prices": [
    160,
    200
   ]
  },
  "White, gold and purple, two tiers": {
   "type": "ask"
  },
  "Coral flowers, three tiers": {
   "type": "ask"
  },
  "Cap and black ribbons": {
   "type": "std"
  },
  "Graduate girl": {
   "type": "std"
  },
  "Black and gold graduate": {
   "type": "std",
   "red": 1
  },
  "Christening cross": {
   "type": "std"
  },
  "Oh Baby elephants": {
   "type": "std",
   "decor": 1
  },
  "Oh Baby number two": {
   "type": "std",
   "decor": 1
  },
  "Cream and gold butterflies, 12": {
   "type": "cup",
   "pack": "12"
  },
  "Two tone pink, 12": {
   "type": "cup",
   "pack": "12"
  },
  "Safari theme, 24": {
   "type": "cup",
   "pack": "24"
  },
  "Red and white gift box, 6": {
   "type": "cup",
   "pack": "6"
  },
  "Black and gold fortieth": {
   "type": "std",
   "decor": 1,
   "colour": 1
  },
  "Black and silver bottle cake": {
   "type": "ask"
  },
  "Princess butterflies": {
   "type": "std",
   "decor": 1
  },
  "Minnie first birthday": {
   "type": "std",
   "decor": 1
  },
  "Gold fleck roses": {
   "type": "std",
   "decor": 1
  },
  "Red roses and gold": {
   "type": "std",
   "decor": 1
  },
  "Best Dad and Husband": {
   "type": "std"
  }
 },
 "times": [
  "10 am",
  "11 am",
  "12 noon",
  "1 pm",
  "2 pm",
  "3 pm",
  "4 pm",
  "5 pm",
  "6 pm",
  "7 pm"
 ],
 "closed": [],
 "extraColour": 20
};
