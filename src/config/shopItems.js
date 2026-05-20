const SHOP_ITEMS_LIST = [
  { id: "raider", name: "Raider Title", price: 5000, unique: true, category: "title" },
  { id: "stimpack", name: "Stimpack", price: 150, unique: false, category: "consumable" },
  { id: "caravan_card_pack", name: "Caravan Card Pack", price: 1000, unique: false, category: "cards" },
  { id: "vaultDweller", name: "Vault Dweller", price: 1000, unique: false, category: "title" },
  { id: "nateTheRake", name: "Nate the Rake", price: 10000, unique: false, category: "title" },
  { id: "high_roller", name: "High Roller", price: 500000, unique: true, category: "title" }
];

const SHOP_ITEMS = Object.fromEntries(
  SHOP_ITEMS_LIST.map((item) => [item.id, item])
);

module.exports = { SHOP_ITEMS, SHOP_ITEMS_LIST };
