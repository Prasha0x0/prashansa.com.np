// Live Kathmandu time in the hero meta line. Not a live region: it would talk every minute.
// An inline script in Hero.astro sets the first value before first paint.
export function initClock(): void {
  const time = document.getElementById('clock') as HTMLTimeElement | null;
  const wrap = time?.parentElement;
  if (!time || !wrap) return;

  const timeZone = 'Asia/Kathmandu';
  const text = new Intl.DateTimeFormat('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone });
  const machine = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone });

  const hands = () => {
    const [hour, minute] = time.dateTime.split(':').map(Number);
    if (hour === undefined || minute === undefined) return;
    document.getElementById('hour-hand')?.setAttribute('transform', `rotate(${hour * 30 + minute / 2} 10 10)`);
    document.getElementById('minute-hand')?.setAttribute('transform', `rotate(${minute * 6} 10 10)`);
  };

  const tick = () => {
    const now = new Date();
    // No-break space, so "8:14 pm" never splits across lines.
    time.textContent = text.format(now).replace(/\s/g, ' ');
    time.dateTime = machine.format(now);
    hands();
    // Next update just after the minute changes.
    window.setTimeout(tick, 60_000 - (Date.now() % 60_000) + 50);
  };
  // The inline script normally set the time already; then update at the next minute.
  if (time.textContent) window.setTimeout(tick, 60_000 - (Date.now() % 60_000) + 50);
  else tick();
  hands();
  wrap.hidden = false;
}
