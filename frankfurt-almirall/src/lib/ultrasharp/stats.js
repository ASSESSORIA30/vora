const residual = () => ({ stops: 0, withResidual: 0, frames: 0, maxFrames: 0, maxMs: 0 });
export class Stats {
    constructor() {
        this.tier = '';
        this.canvas = { w: 0, h: 0, dpr: 1 };
        this.frame = 0;
        this.goal = 0;
        this.shown = -1;
        /** refreshes while scrolling: exact frame on screen, or a sharp frame on the way to it */
        this.moving = { exact: 0, held: 0 };
        this.lagSum = 0;
        this.lagMax = 0;
        this.decoded = 0;
        this.dropped = 0;
        this.decodeMs = 0;
        this.renderMs = 0;
        this.bytes = 0;
        this.requests = 0;
        this.memoryBytes = 0;
        this.fps = 0;
        this.fpsLow = 0;
        this.longFrames = 0;
        this.firstFrameMs = 0;
        this.rest = residual();
        this.gesture = residual();
        this.lastGoal = -1;
        this.goalAt = 0;
        this.inputAt = 0;
        this.epScroll = { n: 0, last: 0, closed: true };
        this.epInput = { n: 0, last: 0, closed: true };
        this.windowStart = 0;
        this.windowFrames = 0;
        this.usual = 16.7;
        this.movedInWindow = false;
    }
    goalIs(frame, now) {
        if (frame === this.lastGoal)
            return;
        this.lastGoal = frame;
        this.goalAt = now;
        this.epScroll = { n: 0, last: 0, closed: false };
    }
    input(now) {
        this.inputAt = now;
        this.epInput = { n: 0, last: 0, closed: false };
    }
    /** the scroll has moved within the last 100 ms */
    scrolling(now) {
        return now - this.goalAt < 100;
    }
    shownChanged(now) {
        // 50 ms: three refreshes with the scroll still is a stop, not a gap between two scroll events
        if (this.goalAt && now - this.goalAt > 50) {
            this.epScroll.n++;
            this.epScroll.last = now;
        }
        if (this.inputAt && now - this.inputAt > 50) {
            this.epInput.n++;
            this.epInput.last = now;
        }
    }
    showed(exact, lag) {
        if (exact)
            this.moving.exact++;
        else
            this.moving.held++;
        this.lagSum += lag;
        if (lag > this.lagMax)
            this.lagMax = lag;
    }
    decodeTook(ms) {
        this.decoded++;
        this.decodeMs += (ms - this.decodeMs) * (this.decodeMs ? 0.15 : 1);
    }
    renderTook(ms) {
        this.renderMs += (ms - this.renderMs) * (this.renderMs ? 0.1 : 1);
    }
    downloaded(bytes) {
        this.bytes += bytes;
        this.requests++;
    }
    tick(now, dtMs, moving) {
        if (dtMs < 100) {
            this.usual += (Math.min(dtMs, this.usual * 1.2) - this.usual) * 0.02;
            if (moving && dtMs > this.usual * 1.5)
                this.longFrames++;
        }
        if (!this.windowStart)
            this.windowStart = now;
        this.windowFrames++;
        this.movedInWindow || (this.movedInWindow = moving);
        if (now - this.windowStart >= 1000) {
            this.fps = (this.windowFrames * 1000) / (now - this.windowStart);
            if (this.movedInWindow && (this.fpsLow === 0 || this.fps < this.fpsLow))
                this.fpsLow = this.fps;
            this.windowStart = now;
            this.windowFrames = 0;
            this.movedInWindow = false;
        }
        if (!this.epScroll.closed && now - this.goalAt > 700)
            this.close(this.epScroll, this.goalAt, this.rest);
        if (!this.epInput.closed && now - this.inputAt > 700 && now - this.goalAt > 700)
            this.close(this.epInput, this.inputAt, this.gesture);
    }
    /** share of the refreshes while scrolling with the exact frame on screen, and the mean lag in frames */
    shares() {
        const n = this.moving.exact + this.moving.held || 1;
        return { exact: this.moving.exact / n, held: this.moving.held / n, meanLag: this.lagSum / n };
    }
    /** start counting afresh (tests) */
    reset() {
        this.moving = { exact: 0, held: 0 };
        this.lagSum = 0;
        this.lagMax = 0;
        this.fpsLow = 0;
        this.longFrames = 0;
        this.rest = residual();
        this.gesture = residual();
    }
    close(ep, from, into) {
        ep.closed = true;
        into.stops++;
        if (!ep.n)
            return;
        into.withResidual++;
        into.frames += ep.n;
        into.maxFrames = Math.max(into.maxFrames, ep.n);
        into.maxMs = Math.max(into.maxMs, ep.last - from);
    }
}
