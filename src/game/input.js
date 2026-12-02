// Dokunmatik kontrollerden (React) Phaser'a giden sanal giriş durumu
export const virtualInput = {
  dx: 0, // -1..1
  dy: 0, // -1..1
  actionQueued: false,
};

export function queueAction() {
  virtualInput.actionQueued = true;
}

export function consumeAction() {
  const v = virtualInput.actionQueued;
  virtualInput.actionQueued = false;
  return v;
}
