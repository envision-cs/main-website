// IDs are specific to Envision. Focus and Beck sell some of the same styles.
const eligible = new Set([
  483289653,
  122158723, // Core 365 78181R and 88181R
  124466310, // CE701
  476845748,
  476864940, // D995W and D995
  122158713,
  483289645, // Columbia Tamiami short sleeves
]);

type Cart = { items: { product: { id: number }; quantity: number }[] };
type Page = { type: string; productId?: number };
type Store = {
  OnCartChanged: { add: (fn: (cart: Cart) => void) => void };
  OnPageLoaded: { add: (fn: (page: Page) => void) => void };
  Cart: { get: (fn: (cart: Cart) => void) => void };
  refreshConfig: () => void;
};

const installed = new WeakSet<Store>();
const styles =
  'Core 365 Radiant polos, CE701 Cruise vests, Devon & Jones D995 and D995W jackets, and Columbia Tamiami short-sleeve shirts.';

export function installShipping(store: Store) {
  if (installed.has(store)) return;
  installed.add(store);
  let page: Page = { type: '' };
  function update(cart: Cart) {
    const count = cart.items.reduce(
      (sum, item) => sum + (eligible.has(Number(item.product.id)) ? Number(item.quantity) : 0),
      0,
    );
    const charge = count > 0 && count < 6;
    const host = window as Window & { ec?: { order?: { extraFields?: Record<string, unknown> } } };
    const fields = (((host.ec ??= {}).order ??= {}).extraFields ??= {});
    const name = 'Mix & Match shipping';
    if (charge !== Boolean(fields.envisionShipping)) {
      if (charge) {
        fields.envisionShipping = {
          value: name,
          options: [{ title: name, surcharge: 30 }],
          surchargeShortName: { name, showSurchargePercentValue: false },
          surchargeType: 'ABSOLUTE',
        };
      } else {
        delete fields.envisionShipping;
      }
      store.refreshConfig();
    }
    const root = document.getElementById('my-store-15518248');
    if (!root) return;
    root.querySelector('.envision-shipping-note')?.remove();
    const product = page.type === 'PRODUCT' && eligible.has(Number(page.productId));
    const bag = page.type === 'CART' && count > 0;
    if (!product && !bag) return;
    const note = document.createElement('aside');
    note.className = 'envision-shipping-note';
    const heading = document.createElement('strong');
    heading.textContent = product
      ? 'Heads up! This item may add $30 in shipping.'
      : charge
        ? 'Heads up! Your total includes a $30 shipping fee.'
        : 'You’ve reached 6 pieces! Shipping is free.';
    note.append(heading);
    if (product) {
      note.append(
        'The fee applies once per order for 1–5 pieces from this group. Mix and match 6 or more for free shipping. Everything else in the store ships free.',
      );
    } else if (charge) {
      note.append(
        `You have ${count} of 6 qualifying pieces. Add ${6 - count} more from this group to remove the fee. Everything else ships free.`,
      );
    }
    if (product || charge) {
      const list = document.createElement('div');
      list.textContent = 'Only these items count toward the 6 — ' + styles;
      note.append(list);
    }
    const anchor = root.querySelector(
      product ? '.product-details__sidebar .product-details__product-price' : '.ec-cart',
    );
    if (anchor && product) anchor.after(note);
    else if (anchor) anchor.before(note);
    else (root.querySelector('.product-details__sidebar') ?? root).prepend(note);
  }
  store.OnCartChanged.add(update);
  store.OnPageLoaded.add((next) => {
    page = next;
    store.Cart.get(update);
  });
  store.Cart.get(update);
}
