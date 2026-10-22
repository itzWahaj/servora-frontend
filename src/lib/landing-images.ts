/** Shared Unsplash food photography for the marketing site */
export const LANDING_FOOD = {
  hero: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=2400&q=80",
  steak: "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=1200&q=80",
  pasta: "https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&w=1200&q=80",
  burger: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=1200&q=80",
  pizza: "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=1200&q=80",
  salad: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=1200&q=80",
  dessert: "https://images.unsplash.com/photo-1488477181946-6428a0291777?auto=format&fit=crop&w=1200&q=80",
  brunch: "https://images.unsplash.com/photo-1504754524776-8f4f37790ca0?auto=format&fit=crop&w=1200&q=80",
  sushi: "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=1200&q=80",
  cocktail: "https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?auto=format&fit=crop&w=1200&q=80",
  plating: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=1200&q=80",
  kitchen: "https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&w=1200&q=80",
  coffee: "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1200&q=80",
  tacos: "https://images.unsplash.com/photo-1565299585323-38d6b0865b47?auto=format&fit=crop&w=1200&q=80",
  fries: "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=1200&q=80",
  wings: "https://images.unsplash.com/photo-1567620832903-9fc6debc209f?auto=format&fit=crop&w=1200&q=80",
  sandwich: "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=1200&q=80",
  shawarma: "https://images.unsplash.com/photo-1529006557810-274b9b2fc783?auto=format&fit=crop&w=1200&q=80",
} as const;

/** 32 images → 8 per column so the 3D marquee has no empty center tile */
export const MARQUEE_IMAGES = [
  LANDING_FOOD.plating,
  LANDING_FOOD.steak,
  LANDING_FOOD.pasta,
  LANDING_FOOD.burger,
  LANDING_FOOD.pizza,
  LANDING_FOOD.salad,
  LANDING_FOOD.dessert,
  LANDING_FOOD.brunch,
  LANDING_FOOD.sushi,
  LANDING_FOOD.cocktail,
  LANDING_FOOD.kitchen,
  LANDING_FOOD.coffee,
  LANDING_FOOD.tacos,
  LANDING_FOOD.fries,
  LANDING_FOOD.wings,
  LANDING_FOOD.sandwich,
  LANDING_FOOD.shawarma,
  LANDING_FOOD.plating,
  LANDING_FOOD.steak,
  LANDING_FOOD.pasta,
  LANDING_FOOD.burger,
  LANDING_FOOD.pizza,
  LANDING_FOOD.salad,
  LANDING_FOOD.dessert,
  LANDING_FOOD.brunch,
  LANDING_FOOD.sushi,
  LANDING_FOOD.cocktail,
  LANDING_FOOD.kitchen,
  LANDING_FOOD.coffee,
  LANDING_FOOD.tacos,
  LANDING_FOOD.fries,
  LANDING_FOOD.wings,
];

export const PARALLAX_DISHES = [
  { title: "Fire-Kissed Steak", link: "#menu", thumbnail: LANDING_FOOD.steak },
  { title: "Hand-Cut Pasta", link: "#menu", thumbnail: LANDING_FOOD.pasta },
  { title: "Smash Burger", link: "#menu", thumbnail: LANDING_FOOD.burger },
  { title: "Wood-Fired Pizza", link: "#menu", thumbnail: LANDING_FOOD.pizza },
  { title: "Garden Bowl", link: "#menu", thumbnail: LANDING_FOOD.salad },
  { title: "Midnight Dessert", link: "#menu", thumbnail: LANDING_FOOD.dessert },
  { title: "Weekend Brunch", link: "#menu", thumbnail: LANDING_FOOD.brunch },
  { title: "Chef's Plating", link: "#menu", thumbnail: LANDING_FOOD.plating },
  { title: "Sushi Night", link: "#menu", thumbnail: LANDING_FOOD.sushi },
  { title: "House Cocktails", link: "#menu", thumbnail: LANDING_FOOD.cocktail },
  { title: "Open Kitchen", link: "#story", thumbnail: LANDING_FOOD.kitchen },
  { title: "Slow Coffee", link: "#menu", thumbnail: LANDING_FOOD.coffee },
  { title: "Street Tacos", link: "#menu", thumbnail: LANDING_FOOD.tacos },
  { title: "Crispy Fries", link: "#menu", thumbnail: LANDING_FOOD.fries },
  { title: "Share Plates", link: "#menu", thumbnail: LANDING_FOOD.wings },
];

export const KITCHEN_CREW = [
  {
    id: 1,
    name: "Amina R.",
    designation: "Executive Chef",
    image:
      "https://images.unsplash.com/photo-1583394293214-28ded15ee548?auto=format&fit=crop&w=800&q=80",
  },
  {
    id: 2,
    name: "Leo M.",
    designation: "Grill Station",
    image:
      "https://images.unsplash.com/photo-1577219491135-ce391730fb2c?auto=format&fit=crop&w=800&q=80",
  },
  {
    id: 3,
    name: "Sara K.",
    designation: "Pastry Lead",
    image:
      "https://images.unsplash.com/photo-1595273670150-bd0c3c392e46?auto=format&fit=crop&w=800&q=80",
  },
  {
    id: 4,
    name: "Omar H.",
    designation: "Sous Chef",
    image:
      "https://images.unsplash.com/photo-1607631568010-a87245c0daf8?auto=format&fit=crop&w=800&q=80",
  },
  {
    id: 5,
    name: "Nina P.",
    designation: "Front of House",
    image:
      "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=800&q=80",
  },
];
