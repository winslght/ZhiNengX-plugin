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

const PEN_SIZE = 3.5;
const STROKE_OPTIONS = { size: PEN_SIZE, thinning: 0.55, smoothing: 0.5, streamline: 0.35 };

function outlinePath({ points, pointerType }, last) {
    const outline = getStroke(points, { ...STROKE_OPTIONS, simulatePressure: pointerType !== 'pen', last });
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
    const y = sample.clientY - bounds.top;
    // Some pens report zero pressure on pointerup after recording the last contact.
    const pressure = ending ? previous[2] : (sample.pressure || 0.5);
    if (previous && previous[0] === x && previous[1] === y && previous[2] === pressure) return;
    stroke.points.push([x, y, pressure]);
}

export function createScratchpadInk(canvas, { getColor, onChange }) {
    const context = canvas.getContext('2d');
    const binding = new AbortController();
    let strokes = [];
    let activeStroke = null;
    let frame = null;

    function render() {
        frame = null;
        const bounds = canvas.getBoundingClientRect();
        if (!bounds.width || !bounds.height) return;

        const ratio = window.devicePixelRatio || 1;
        const width = Math.round(bounds.width * ratio);
        const height = Math.round(bounds.height * ratio);
        if (canvas.width !== width) canvas.width = width;
        if (canvas.height !== height) canvas.height = height;
        context.setTransform(width / bounds.width, 0, 0, height / bounds.height, 0, 0);
        context.clearRect(0, 0, bounds.width, bounds.height);

        for (const { color, path } of strokes) {
            context.fillStyle = color;
            context.fill(path);
        }
        if (activeStroke) {
            context.fillStyle = activeStroke.color;
            context.fill(outlinePath(activeStroke, false));
        }
    }

    function scheduleRender() {
        if (frame === null) frame = requestAnimationFrame(render);
    }

    function finish() {
        if (!activeStroke) return;
        const stroke = activeStroke;
        activeStroke = null;
        strokes.push({ color: stroke.color, path: outlinePath(stroke, true) });
        if (canvas.hasPointerCapture(stroke.pointerId)) canvas.releasePointerCapture(stroke.pointerId);
        scheduleRender();
        onChange();
    }

    function pointerDown(event) {
        if (activeStroke || event.button !== 0 || !['pen', 'mouse'].includes(event.pointerType)) return;
        const { pointerId, pointerType } = event;
        const bounds = canvas.getBoundingClientRect();
        activeStroke = { pointerId, pointerType, color: getColor(), points: [], width: bounds.width, height: bounds.height };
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
        if (bounds.width !== activeStroke.width || bounds.height !== activeStroke.height) {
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
        if (event.type === 'pointerup' && bounds.width === activeStroke.width && bounds.height === activeStroke.height) {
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
