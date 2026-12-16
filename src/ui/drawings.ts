/** Small pictures used inside the HTML screens. */
export const LEVER = `<svg viewBox="0 0 110 190" aria-hidden="true"><rect x="22" y="78" width="66" height="106" rx="9" fill="#0a090b"/><rect x="28" y="84" width="54" height="94" rx="6" fill="#3a3640"/><rect x="48" y="90" width="14" height="80" rx="7" fill="#0a090b"/><g id="arm"><rect x="49" y="26" width="12" height="104" rx="5" fill="#a89d86"/><rect x="57" y="26" width="4" height="104" fill="#6a6252"/><circle cx="55" cy="26" r="23" fill="#6f0d12"/><circle cx="55" cy="24" r="21" fill="#b3141b"/><ellipse cx="47" cy="15" rx="7" ry="5" fill="#f3a79c"/></g><text x="55" y="188" text-anchor="middle" fill="#d8ceb6" font-size="22" font-family="Grenze Gotisch,serif" font-weight="700" id="levt">All in</text></svg>`;

export const THING = `<svg viewBox="0 0 220 130" aria-hidden="true"><rect width="220" height="130" fill="#a89d86"/><circle cx="178" cy="28" r="14" fill="#d8ceb6"/><path d="M48 104C44 40 76 14 108 14s66 26 60 90z" fill="#0a090b"/><path d="M168 100c26-8 30-40 14-58 16 2 34 34 18 62z" fill="#0a090b"/><g fill="#d8ceb6"><circle cx="90" cy="54" r="9"/><circle cx="122" cy="50" r="12"/><circle cx="106" cy="78" r="6"/></g><g fill="#0a090b"><circle cx="91" cy="55" r="4"/><circle cx="123" cy="52" r="5"/></g><path d="M0 98q14-9 28 0t28 0 28 0 28 0 28 0 28 0 28 0 28 0v32H0z" fill="#5b5548"/></svg>`;

const pic = (inside: string) =>
  `<svg viewBox="0 0 120 90" aria-hidden="true"><rect width="120" height="90" fill="#a89d86"/>${inside}</svg>`;
/** Things for sale in the Argus. */
export const PICTURES = {
  boat: pic(
    '<path d="M14 48h92L92 70H30z" fill="#0a090b"/><path d="M18 53h84" stroke="#d8ceb6" stroke-width="3"/><path d="M30 44L70 78M90 42L56 80" stroke="#d8ceb6" stroke-width="4"/><path d="M0 72q10-6 20 0t20 0 20 0 20 0 20 0 20 0v18H0z" fill="#3d4f55"/>',
  ),
  hand: pic(
    '<path d="M44 84V48L34 34q-2-8 6-6l12 12V14q4-6 9 0v22-26q5-6 10 0v28-22q5-5 9 0v26l2-12q6-4 8 2l-4 24q-4 16-12 22v10z" fill="#0a090b"/><path d="M52 60q10 6 20 0M50 68q12 6 24 0" stroke="#a89d86" stroke-width="2" fill="none"/><rect x="40" y="76" width="42" height="8" fill="#b3141b"/>',
  ),
  kettle: pic(
    '<path d="M30 74q-6-42 30-42t30 42z" fill="#0a090b"/><path d="M88 46l18-12-10 26z" fill="#0a090b"/><path d="M36 34Q60 2 84 34" stroke="#0a090b" stroke-width="6" fill="none"/><circle cx="50" cy="52" r="4" fill="#d8ceb6"/><circle cx="68" cy="52" r="4" fill="#d8ceb6"/><ellipse cx="59" cy="64" rx="6" ry="5" fill="#d8ceb6"/>',
  ),
  hat: pic(
    '<path d="M20 62q40 16 80 0-6-36-40-38-34 2-40 38z" fill="#0a090b"/><path d="M56 26l4-18 4 18z" fill="#d8ceb6"/><path d="M28 56q32 12 64 0" stroke="#d8ceb6" stroke-width="3" fill="none"/><circle cx="60" cy="46" r="7" fill="#b3141b"/>',
  ),
  egg: pic(
    '<ellipse cx="60" cy="48" rx="26" ry="33" fill="#0a090b"/><path d="M42 40l8 8 8-10 8 12 8-10 6 6" stroke="#d8ceb6" stroke-width="3" fill="none"/><path d="M40 78h40l8 8H32z" fill="#5b5548"/>',
  ),
};

export const GOOSE =
  '<svg viewBox="0 0 120 100" aria-hidden="true"><path d="M18 62Q14 92 56 92T104 62Q98 46 74 52T40 48L44 18Q42 4 30 8 20 12 22 22z" fill="#d8ceb6"/><path d="M22 14L2 20l20 6z" fill="#b3141b"/><circle cx="31" cy="16" r="3.4" fill="#0a090b"/><path d="M27 10l10 3" stroke="#0a090b" stroke-width="2.6"/><path d="M50 60q24-6 42 6-20 16-42-6z" fill="#a89d86"/><path d="M50 92v8M66 92v8" stroke="#b3141b" stroke-width="4"/></svg>';
