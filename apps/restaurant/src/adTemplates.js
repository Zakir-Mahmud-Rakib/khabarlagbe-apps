// Popup ad designs and the fields each one needs. Same list as the admin panel (Ads).
export const FIELD = {
 "discountPct": {
  "label": "Discount %",
  "type": "number",
  "ph": "20"
 },
 "tagline": {
  "label": "Short line",
  "max": 60
 },
 "itemName": {
  "label": "Dish name",
  "max": 40
 },
 "price": {
  "label": "Price (\u09f3)",
  "type": "number",
  "ph": "499"
 },
 "oldPrice": {
  "label": "Old price (\u09f3)",
  "type": "number",
  "ph": "699"
 },
 "headline": {
  "label": "Headline",
  "max": 30
 },
 "code": {
  "label": "Coupon code",
  "max": 16,
  "ph": "FIRST100"
 },
 "minOrder": {
  "label": "Minimum order (\u09f3)",
  "type": "number",
  "ph": "300"
 },
 "timeText": {
  "label": "Time",
  "max": 24,
  "ph": "3 PM to 6 PM"
 },
 "items": {
  "label": "Items (comma separated, up to 4)",
  "ph": "Pizza, Chicken fry, Cold drink"
 }
};
export const TEMPLATES = [
 {
  "id": "plate",
  "name": "Food plate",
  "hint": "Photos drop onto a plate",
  "photos": 3,
  "fields": [
   "discountPct",
   "tagline"
  ]
 },
 {
  "id": "rider",
  "name": "Delivery rider",
  "hint": "Rider rides in, highlights the restaurant",
  "photos": 0,
  "fields": [
   "discountPct",
   "tagline"
  ]
 },
 {
  "id": "spin",
  "name": "Spin offer",
  "hint": "Slot reels land on the discount",
  "photos": 0,
  "fields": [
   "discountPct",
   "tagline"
  ],
  "req": [
   "discountPct"
  ]
 },
 {
  "id": "tag",
  "name": "Hanging tag",
  "hint": "A new dish with its price",
  "photos": 1,
  "reqPhoto": true,
  "fields": [
   "itemName",
   "price"
  ],
  "req": [
   "itemName",
   "price"
  ]
 },
 {
  "id": "flash",
  "name": "Flash sale",
  "hint": "Countdown and a slashed price",
  "photos": 1,
  "fields": [
   "itemName",
   "oldPrice",
   "price"
  ],
  "req": [
   "itemName",
   "price"
  ]
 },
 {
  "id": "coupon",
  "name": "Coupon ticket",
  "hint": "Code on a ticket (create it under Offers too)",
  "photos": 0,
  "fields": [
   "headline",
   "price",
   "discountPct",
   "code",
   "minOrder"
  ],
  "req": [
   "code"
  ],
  "label": {
   "price": "Amount off (৳)",
   "discountPct": "Or percent off (%)",
   "headline": "Top line (for example Your first order)"
  }
 },
 {
  "id": "combo",
  "name": "Combo deal",
  "hint": "Up to 3 items, one combo price",
  "photos": 3,
  "fields": [
   "headline",
   "items",
   "oldPrice",
   "price"
  ],
  "req": [
   "headline",
   "price"
  ],
  "label": {
   "headline": "Combo name",
   "price": "Combo price (৳)",
   "oldPrice": "Separate items price (৳)"
  }
 },
 {
  "id": "freedelivery",
  "name": "Free delivery",
  "hint": "Free delivery banner (create it under Offers too)",
  "photos": 0,
  "fields": [
   "minOrder",
   "tagline"
  ]
 },
 {
  "id": "bogo",
  "name": "Buy 1 get 1",
  "hint": "Two plates, one free",
  "photos": 2,
  "fields": [
   "itemName",
   "tagline"
  ],
  "label": {
   "itemName": "Dish (for example Pizza)"
  }
 },
 {
  "id": "festival",
  "name": "Festival",
  "hint": "Eid, Ramadan, Boishakh",
  "photos": 0,
  "fields": [
   "headline",
   "tagline",
   "discountPct"
  ],
  "req": [
   "headline"
  ],
  "label": {
   "headline": "Festival title (for example Iftar special)"
  }
 },
 {
  "id": "happyhour",
  "name": "Happy hour",
  "hint": "Clock with a time window",
  "photos": 0,
  "fields": [
   "timeText",
   "discountPct",
   "tagline"
  ],
  "req": [
   "timeText",
   "discountPct"
  ]
 },
 {
  "id": "opening",
  "name": "New restaurant",
  "hint": "Grand opening, logo on show",
  "photos": 0,
  "fields": [
   "headline",
   "discountPct",
   "tagline"
  ],
  "req": [
   "discountPct"
  ],
  "label": {
   "headline": "Line under the name (default: Now open near you)"
  }
 },
 {
  "id": "weekend",
  "name": "Weekend special",
  "hint": "Day chips and a fixed price",
  "photos": 1,
  "fields": [
   "headline",
   "items",
   "price",
   "tagline"
  ],
  "req": [
   "price"
  ],
  "label": {
   "items": "Days (default FRI, SAT)",
   "tagline": "What is included"
  }
 },
 {
  "id": "gift",
  "name": "Free gift",
  "hint": "A free item with the order",
  "photos": 0,
  "fields": [
   "itemName",
   "tagline"
  ],
  "req": [
   "itemName"
  ],
  "label": {
   "itemName": "Free item (for example cold drink)",
   "tagline": "Condition (for example With any large pizza today)"
  }
 },
 {
  "id": "lunch",
  "name": "Lunch deal",
  "hint": "Lunch box at a fixed price",
  "photos": 1,
  "fields": [
   "price",
   "timeText",
   "tagline"
  ],
  "req": [
   "price"
  ],
  "label": {
   "tagline": "What is included"
  }
 },
 {
  "id": "toprated",
  "name": "Top rated",
  "hint": "Shows the real rating",
  "photos": 0,
  "fields": [
   "tagline"
  ],
  "label": {
   "tagline": "Small line (optional)"
  }
 },
 {
  "id": "cashback",
  "name": "Cashback",
  "hint": "Online payment offer (create it under Offers too)",
  "photos": 0,
  "fields": [
   "price",
   "tagline"
  ],
  "req": [
   "price"
  ],
  "label": {
   "price": "Cashback amount (৳)",
   "tagline": "Condition (for example On your first online payment)"
  }
 },
 {
  "id": "night",
  "name": "Late night",
  "hint": "Dark night theme",
  "photos": 0,
  "fields": [
   "headline",
   "timeText",
   "tagline"
  ],
  "label": {
   "headline": "Headline (default Midnight cravings?)",
   "timeText": "Hours (for example Open till 3 AM)"
  }
 },
 {
  "id": "image",
  "name": "My own image",
  "hint": "Upload a tall picture"
 }
];
