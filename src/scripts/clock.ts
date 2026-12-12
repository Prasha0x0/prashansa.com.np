// Live Kathmandu time in the hero meta line. Not a live region: it would talk every minute.
export function initClock(): void {
  const time = document.getElementById('clock') as HTMLTimeElement | null;
  const wrap = time?.parentElement;
  if (!time || !wrap) return;

  const timeZone = 'Asia/Kathmandu';
  const tick = () => {
    const now = new Date();
    // One formatter for both the machine-readable time and the visible 12-hour clock.
    const value = now.toLocaleTimeString('en-GB', { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
    const hour = Number(value.slice(0, 2));
    time.dateTime = value;
    time.textContent = `${hour % 12 || 12}:${value.slice(3)}\u00a0${hour < 12 ? 'am' : 'pm'}`;
    // Next update just after the minute changes.
    window.setTimeout(tick, 60_000 - (Date.now() % 60_000) + 50);
  };
  tick();
  wrap.hidden = false;
}
