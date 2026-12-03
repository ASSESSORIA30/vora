export function bindScroll(engine, o) {
    let raf = 0;
    let dead = false;
    const input = () => engine.setInput();
    const progress = () => {
        const r = o.track.getBoundingClientRect();
        const len = o.length ? o.length() : r.height - window.innerHeight;
        return len > 0 ? Math.min(1, Math.max(0, -r.top / len)) : 0;
    };
    const loop = () => {
        if (dead)
            return;
        // read where the page is now, every refresh: no scroll event can be older than this
        const p = progress();
        engine.setProgress(p);
        engine.step();
        o.onProgress?.(p);
        raf = requestAnimationFrame(loop);
    };
    engine.snap(progress());
    raf = requestAnimationFrame(loop);
    const ro = new ResizeObserver(() => engine.resize());
    ro.observe(o.track);
    window.addEventListener('wheel', input, { passive: true });
    window.addEventListener('touchmove', input, { passive: true });
    return {
        destroy() {
            dead = true;
            cancelAnimationFrame(raf);
            ro.disconnect();
            window.removeEventListener('wheel', input);
            window.removeEventListener('touchmove', input);
        },
    };
}
