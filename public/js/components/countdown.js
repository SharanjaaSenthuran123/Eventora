export function renderCountdown(targetIso, mountId = 'countdown') {
  const mount = document.getElementById(mountId);
  if (!mount || !targetIso) return () => {};

  const target = new Date(targetIso).getTime();

  function tick() {
    const diff = target - Date.now();
    if (diff <= 0) {
      mount.innerHTML = '<span class="countdown__label">Event has started</span>';
      return;
    }
    const days = Math.floor(diff / 86400000);
    const hours = Math.floor((diff % 86400000) / 3600000);
    const mins = Math.floor((diff % 3600000) / 60000);
    const secs = Math.floor((diff % 60000) / 1000);
    mount.innerHTML = `
      <div class="countdown" role="timer" aria-live="polite">
        <div class="countdown__unit"><span class="countdown__num">${days}</span><span class="countdown__lbl">Days</span></div>
        <div class="countdown__unit"><span class="countdown__num">${hours}</span><span class="countdown__lbl">Hours</span></div>
        <div class="countdown__unit"><span class="countdown__num">${mins}</span><span class="countdown__lbl">Min</span></div>
        <div class="countdown__unit"><span class="countdown__num">${secs}</span><span class="countdown__lbl">Sec</span></div>
      </div>
    `;
  }

  tick();
  const id = setInterval(tick, 1000);
  return () => clearInterval(id);
}
