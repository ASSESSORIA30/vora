/** a stop's local progress: 0 before it, 1 after it, linear in between (from/to are tour progress, 0 → 1) */
export const stopProgress = (p, s) => (s.to <= s.from ? (p >= s.from ? 1 : 0) : Math.min(1, Math.max(0, (p - s.from) / (s.to - s.from))));
/** the stop the tour is in (the last one whose start has been passed), or -1 before the first */
export function currentStop(p, stops) {
    let cur = -1;
    for (let i = 0; i < stops.length; i++)
        if (p >= stops[i].from)
            cur = i;
    return cur;
}
/** stops given in frames, as tour progress */
export const stopsFromFrames = (stops, progressOf) => stops.map((s) => ({ id: s.id, from: progressOf(s.from), to: progressOf(s.to) }));
