import type { HsvaColor } from '../types.js';
import { fire, render } from '../utils/dom.js';
import { clamp } from '../utils/math.js';

export interface Offset {
  x: number;
  y: number;
}

// Check if an event was triggered by touch
const isTouch = (e: Event): e is TouchEvent => 'touches' in e;

const pointerMove = (target: Slider, event: Event): void => {
  const pointer = isTouch(event) ? event.touches[0] : (event as MouseEvent);
  const rect = target.el.getBoundingClientRect();

  fire(
    target.el,
    'move',
    target.getMove({
      x: clamp((pointer.pageX - (rect.left + window.pageXOffset)) / rect.width),
      y: clamp((pointer.pageY - (rect.top + window.pageYOffset)) / rect.height)
    })
  );
};

const keyMove = (target: Slider, event: KeyboardEvent): void => {
  // We use `keyCode` instead of `key` to reduce the size of the library.
  const keyCode = event.keyCode;
  // Ignore all keys except arrow ones, Page Up, Page Down, Home and End.
  if (keyCode > 40 || (target.xy && keyCode < 37) || keyCode < 33) return;
  // Do not scroll page by keys when color picker element has focus.
  event.preventDefault();
  // Send relative offset to the parent component.
  fire(
    target.el,
    'move',
    target.getMove(
      {
        x:
          keyCode === 39 // Arrow Right
            ? 0.01
            : keyCode === 37 // Arrow Left
              ? -0.01
              : keyCode === 34 // Page Down
                ? 0.05
                : keyCode === 33 // Page Up
                  ? -0.05
                  : keyCode === 35 // End
                    ? 1
                    : keyCode === 36 // Home
                      ? -1
                      : 0,
        y:
          keyCode === 40 // Arrow down
            ? 0.01
            : keyCode === 38 // Arrow Up
              ? -0.01
              : 0
      },
      true
    )
  );
};

export abstract class Slider {
  declare nodes: HTMLElement[];

  declare el: HTMLElement;

  declare xy: boolean;

  private dragInput?: 'mouse' | 'touch';

  constructor(root: ShadowRoot, part: string, aria: string, xy: boolean) {
    render(
      root,
      `<div role="slider" tabindex="0" part="${part}" ${aria}><div part="${part}-pointer"></div></div>`
    );

    const el = root.querySelector(`[part=${part}]`) as HTMLElement;
    el.addEventListener('mousedown', this);
    el.addEventListener('touchstart', this);
    el.addEventListener('keydown', this);
    this.el = el;

    this.xy = xy;
    this.nodes = [el.firstChild as HTMLElement, el];
  }

  private toggleDragListeners(active: boolean): void {
    const toggleEvent = active ? document.addEventListener : document.removeEventListener;
    if (this.dragInput === 'touch') {
      toggleEvent('touchmove', this);
      toggleEvent('touchend', this);
      toggleEvent('touchcancel', this);
    } else {
      toggleEvent('mousemove', this);
      toggleEvent('mouseup', this);
    }
  }

  handleEvent(event: Event): void {
    switch (event.type) {
      case 'mousedown':
      case 'touchstart':
        event.preventDefault();
        if (this.dragInput || (!isTouch(event) && (event as MouseEvent).button !== 0)) return;
        this.dragInput = isTouch(event) ? 'touch' : 'mouse';
        this.el.focus();
        pointerMove(this, event);
        this.toggleDragListeners(true);
        break;
      case 'mousemove':
      case 'touchmove':
        event.preventDefault();
        pointerMove(this, event);
        break;
      case 'mouseup':
      case 'touchend':
      case 'touchcancel':
        this.toggleDragListeners(false);
        this.dragInput = undefined;
        break;
      case 'keydown':
        keyMove(this, event as KeyboardEvent);
        break;
    }
  }

  abstract getMove(offset: Offset, key?: boolean): Record<string, number>;

  abstract update(hsva: HsvaColor): void;

  style(styles: Array<Record<string, string>>): void {
    styles.forEach((style, i) => {
      for (const p in style) {
        this.nodes[i].style.setProperty(p, style[p]);
      }
    });
  }
}
