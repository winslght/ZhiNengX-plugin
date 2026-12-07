/*! Perfect Freehand — MIT License
 *
 * Copyright (c) 2021 Stephen Ruiz Ltd
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
import { getStroke } from 'perfect-freehand';

const STROKE_OPTIONS = { thinning: 0.55, smoothing: 0.5, streamline: 0.35 };
const ERASER_SIZE = 18;
const MAX_CANVAS_EDGE = 4096;

function outlinePath({ points, pointerType, size, erase }, last) {
    const outline = getStroke(points, {
        ...STROKE_OPTIONS, size, thinning: erase ? 0 : STROKE_OPTIONS.thinning,
        simulatePressure: pointerType !== 'pen', last
    });
    const path = new Path2D();
    outline.forEach(([x, y], index) => {
        if (index === 0) path.moveTo(x, y);
        else path.lineTo(x, y);
    });
    path.closePath();
    return path;
}

function addPoint(stroke, sample, bounds, ending = false) {
    const previous = stroke.points.at(-1);
    const x = sample.clientX - bounds.left;
    const y = sample.clientY - bounds.top + stroke.offset;
    // Some pens report zero pressure on pointerup after recording the last contact.
    const pressure = ending ? previous[2] : (sample.pressure || 0.5);
    if (previous && previous[0] === x && previous[1] === y && previous[2] === pressure) return;
    stroke.points.push([x, y, pressure]);
    stroke.minY = Math.min(stroke.minY, y - stroke.size);
    stroke.maxY = Math.max(stroke.maxY, y + stroke.size);
}

export function createScratchpadInk(canvas, scroller, { getBrush, onChange }) {
    const context = canvas.getContext('2d');
    const binding = new AbortController();
    let strokes = [];
    let activeStroke = null;
    let frame = null;

    function paint({ color, erase, path }) {
        context.globalCompositeOperation = erase ? 'destination-out' : 'source-over';
        context.fillStyle = color;
        context.fill(path);
    }

    function render() {
        frame = null;
        const bounds = canvas.getBoundingClientRect();
        if (!bounds.width || !bounds.height) return;

        const ratio = Math.min(window.devicePixelRatio || 1,
            MAX_CANVAS_EDGE / bounds.width, MAX_CANVAS_EDGE / bounds.height);
        const width = Math.round(bounds.width * ratio);
        const height = Math.round(bounds.height * ratio);
        if (canvas.width !== width) canvas.width = width;
        if (canvas.height !== height) canvas.height = height;
        context.setTransform(width / bounds.width, 0, 0, height / bounds.height, 0, 0);
        context.globalCompositeOperation = 'source-over';
        context.clearRect(0, 0, bounds.width, bounds.height);

        const top = scroller.scrollTop;
        context.translate(0, -top);
        for (const stroke of strokes) {
            if (stroke.maxY >= top && stroke.minY <= top + bounds.height) paint(stroke);
        }
        if (activeStroke) paint({ ...activeStroke, path: outlinePath(activeStroke, false) });
    }

    function scheduleRender() {
        if (frame === null) frame = requestAnimationFrame(render);
    }

    function finish() {
        if (!activeStroke) return;
        const stroke = activeStroke;
        activeStroke = null;
        const { color, erase, minY, maxY } = stroke;
        strokes.push({ color, erase, minY, maxY, path: outlinePath(stroke, true) });
        if (canvas.hasPointerCapture(stroke.pointerId)) canvas.releasePointerCapture(stroke.pointerId);
        scheduleRender();
        onChange();
    }

    function pointerDown(event) {
        if (activeStroke || event.button !== 0 || !['pen', 'mouse'].includes(event.pointerType)) return;
        const { pointerId, pointerType } = event;
        const bounds = canvas.getBoundingClientRect();
        const { color, size, erase } = getBrush();
        activeStroke = {
            pointerId, pointerType, color, erase, size: erase ? ERASER_SIZE : size,
            points: [], width: bounds.width, height: bounds.height, offset: scroller.scrollTop,
            minY: Infinity, maxY: -Infinity
        };
        addPoint(activeStroke, event, bounds);
        // Synthetic test events and canceled contacts have no browser-managed capture.
        try { canvas.setPointerCapture(pointerId); } catch (error) {
            if (error.name !== 'NotFoundError') throw error;
        }
        event.preventDefault();
        scheduleRender();
    }

    function pointerMove(event) {
        if (event.pointerId !== activeStroke?.pointerId) return;
        const bounds = canvas.getBoundingClientRect();
        if (bounds.width !== activeStroke.width || bounds.height !== activeStroke.height ||
            scroller.scrollTop !== activeStroke.offset) {
            finish();
            return;
        }
        for (const sample of event.getCoalescedEvents?.() || []) addPoint(activeStroke, sample, bounds);
        addPoint(activeStroke, event, bounds);
        scheduleRender();
    }

    function pointerEnd(event) {
        if (event.pointerId !== activeStroke?.pointerId) return;
        const bounds = canvas.getBoundingClientRect();
        if (event.type === 'pointerup' && bounds.width === activeStroke.width && bounds.height === activeStroke.height &&
            scroller.scrollTop === activeStroke.offset) {
            addPoint(activeStroke, event, bounds, true);
        }
        finish();
    }

    for (const [type, handler] of [
        ['pointerdown', pointerDown], ['pointermove', pointerMove], ['pointerup', pointerEnd],
        ['pointercancel', pointerEnd], ['lostpointercapture', pointerEnd]
    ]) {
        canvas.addEventListener(type, handler, { signal: binding.signal });
    }
    const resizeObserver = new ResizeObserver(scheduleRender);
    resizeObserver.observe(canvas);
    scroller.addEventListener('scroll', () => {
        if (activeStroke && scroller.scrollTop !== activeStroke.offset) finish();
        scheduleRender();
    }, { signal: binding.signal, passive: true });
    window.addEventListener('resize', scheduleRender, { signal: binding.signal });
    scheduleRender();

    function updateStrokes() {
        scheduleRender();
        onChange();
    }

    return {
        setStrokes(nextStrokes) {
            if (strokes === nextStrokes) return;
            finish();
            strokes = nextStrokes;
            updateStrokes();
        },
        finish,
        hasInk: () => strokes.length > 0,
        undo() {
            finish();
            strokes.pop();
            updateStrokes();
        },
        clear() {
            finish();
            strokes.length = 0;
            updateStrokes();
        },
        destroy() {
            finish();
            binding.abort();
            resizeObserver.disconnect();
            if (frame !== null) cancelAnimationFrame(frame);
        }
    };
}
