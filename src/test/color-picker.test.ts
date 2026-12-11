import { expect } from 'chai';
import sinon from 'sinon';
import { fixtureSync, middleOfNode } from '@vaadin/testing-helpers';
import { hsvaToRgbString, rgbaToHsva } from '../lib/utils/convert';
import type { HexAlphaColorPicker } from '../hex-alpha-color-picker';
import type { HexColorPicker } from '../hex-color-picker';
import type { RgbaColorPicker } from '../rgba-color-picker';
import '../hex-alpha-color-picker.js';
import '../rgba-color-picker.js';

class FakeMouseEvent extends MouseEvent {
  constructor(type: string, values: { pageX: number; pageY: number }) {
    const { pageX, pageY } = values;
    super(type, { bubbles: true, composed: true });

    Object.defineProperties(this, {
      pageX: {
        value: pageX || 0
      },
      pageY: {
        value: pageY || 0
      }
    });
  }
}

class FakeTouchEvent extends TouchEvent {
  constructor(type: string, touches: Array<{ pageX: number; pageY: number }>) {
    super(type, { bubbles: true, composed: true });

    Object.defineProperty(this, 'touches', {
      get() {
        return touches;
      }
    });
  }
}

describe('hex-color-picker', () => {
  let picker: HexColorPicker;

  describe('lazy upgrade', () => {
    it('should work with color property set before upgrade', async () => {
      picker = document.createElement('hex-color-picker');
      document.body.appendChild(picker);
      picker.color = '#123';
      await import('../hex-color-picker');
      expect(picker.color).to.equal('#123');
      document.body.removeChild(picker);
    });
  });

  describe('default', () => {
    beforeEach(() => {
      picker = fixtureSync('<hex-color-picker></hex-color-picker>');
    });

    it('should set default color property value', () => {
      expect(picker.color).to.equal('#000');
    });

    it('should not reflect default color to attribute', () => {
      expect(picker.getAttribute('color')).to.equal(null);
    });

    it('should change display to none when hidden is set', () => {
      picker.setAttribute('hidden', '');
      expect(getComputedStyle(picker).display).to.equal('none');
    });
  });

  describe('color property', () => {
    beforeEach(() => {
      picker = fixtureSync('<hex-color-picker></hex-color-picker>');
      picker.color = '#ccc';
    });

    it('should accept color set as a property', () => {
      expect(picker.color).to.equal('#ccc');
    });

    it('should not reflect color property to attribute', () => {
      expect(picker.getAttribute('color')).to.equal(null);
    });

    it('should not fire color-changed event when property changes', () => {
      const spy = sinon.spy();
      picker.addEventListener('color-changed', spy);
      picker.color = '#123';
      expect(spy.called).to.be.false;
    });
  });

  describe('color attribute', () => {
    beforeEach(() => {
      picker = fixtureSync('<hex-color-picker color="#488"></hex-color-picker>');
    });

    it('should set color based on the attribute value', () => {
      expect(picker.color).to.equal('#488');
    });

    it('should not update attribute when property changes', () => {
      picker.color = '#ccc';
      expect(picker.getAttribute('color')).to.equal('#488');
    });

    it('should update property when attribute changes', () => {
      picker.setAttribute('color', '#ccc');
      expect(picker.color).to.equal('#ccc');
    });

    it('should not fire color-changed event when attribute changes', () => {
      const spy = sinon.spy();
      picker.addEventListener('color-changed', spy);
      picker.setAttribute('color', '#123');
      expect(spy.called).to.be.false;
    });
  });

  describe('interaction', () => {
    let hue: HTMLElement;

    beforeEach(() => {
      picker = fixtureSync('<hex-color-picker color="#488"></hex-color-picker>');
      const root = picker.shadowRoot as ShadowRoot;
      hue = root.querySelector('[part="hue"]') as HTMLElement;
    });

    it('should dispatch color-changed event on mousedown', () => {
      const spy = sinon.spy();
      picker.addEventListener('color-changed', spy);
      const { x, y } = middleOfNode(hue);
      hue.dispatchEvent(new FakeMouseEvent('mousedown', { pageX: x + 10, pageY: y }));
      hue.dispatchEvent(new FakeMouseEvent('mouseup', { pageX: x + 10, pageY: y }));
      expect(spy.callCount).to.equal(1);
    });
  });
});

describe('hex-alpha-color-picker', () => {
  let picker: HexAlphaColorPicker;
  let alpha: HTMLElement;

  beforeEach(() => {
    picker = fixtureSync('<hex-alpha-color-picker color="#112233"></hex-alpha-color-picker>');
    const root = picker.shadowRoot as ShadowRoot;
    alpha = root.querySelector('[part="alpha"]') as HTMLElement;
  });

  it('should use #rrggbbaa format if alpha channel value is less than 1', () => {
    const { x, y } = middleOfNode(alpha);
    alpha.dispatchEvent(new FakeMouseEvent('mousedown', { pageX: x, pageY: y }));
    alpha.dispatchEvent(new FakeMouseEvent('mousemove', { pageX: x + 20, pageY: y }));
    alpha.dispatchEvent(new FakeMouseEvent('mouseup', { pageX: x + 20, pageY: y }));
    expect(picker.color).to.equal('#11223399');
  });
});

describe('rgba-color-picker', () => {
  let picker: RgbaColorPicker;

  let hue: HTMLElement;
  let saturation: HTMLElement;
  let alpha: HTMLElement;

  beforeEach(() => {
    picker = fixtureSync('<rgba-color-picker></rgba-color-picker>');
    picker.setAttribute('color', JSON.stringify({ r: 68, b: 136, g: 136, a: 1 }));
    const root = picker.shadowRoot as ShadowRoot;
    hue = root.querySelector('[part="hue"]') as HTMLElement;
    saturation = root.querySelector('[part="saturation"]') as HTMLElement;
    alpha = root.querySelector('[part="alpha"]') as HTMLElement;
  });

  describe('pointers', () => {
    it('should set saturation background color', () => {
      const hsva = rgbaToHsva(picker.color);
      const bgColor = hsvaToRgbString({ h: hsva.h, s: 100, v: 100, a: 1 });
      expect(getComputedStyle(saturation).backgroundColor).to.equal(bgColor);
    });

    it('should set saturation pointer color', () => {
      const pointer = saturation.firstChild as HTMLElement;
      expect(getComputedStyle(pointer).color).to.equal('rgb(68, 136, 136)');
    });

    it('should set saturation pointer coordinates', () => {
      const hsva = rgbaToHsva(picker.color);
      const pointer = saturation.firstChild as HTMLElement;
      expect(pointer.style.top).to.equal(`${100 - hsva.v}%`);
      expect(pointer.style.left).to.equal(`${hsva.s}%`);
    });

    it('should set hue pointer color', () => {
      const hsva = rgbaToHsva(picker.color);
      const bgColor = hsvaToRgbString({ h: hsva.h, s: 100, v: 100, a: 1 });
      const pointer = hue.firstChild as HTMLElement;
      expect(getComputedStyle(pointer).color).to.equal(bgColor);
    });

    it('should set hue pointer coordinate', () => {
      const hsv = rgbaToHsva(picker.color);
      const pointer = hue.firstChild as HTMLElement;
      expect(pointer.style.left).to.equal(`${(hsv.h / 360) * 100}%`);
    });

    it('should set alpha pointer coordinate', () => {
      const pointer = alpha.firstChild as HTMLElement;
      expect(pointer.style.left).to.equal('100%');
    });
  });

  describe('interaction', () => {
    it('should focus the slider on mousedown', () => {
      const spy = sinon.spy(hue, 'focus');
      const { x, y } = middleOfNode(hue);
      hue.dispatchEvent(new FakeMouseEvent('mousedown', { pageX: x + 10, pageY: y }));
      expect(spy.callCount).to.equal(1);
    });

    it('should dispatch color-changed event on mousedown', () => {
      const spy = sinon.spy();
      picker.addEventListener('color-changed', spy);
      const { x, y } = middleOfNode(hue);
      hue.dispatchEvent(new FakeMouseEvent('mousedown', { pageX: x + 10, pageY: y }));
      hue.dispatchEvent(new FakeMouseEvent('mouseup', { pageX: x + 10, pageY: y }));
      expect(spy.callCount).to.equal(1);
    });

    it('should dispatch color-changed event on mousemove', () => {
      const spy = sinon.spy();
      picker.addEventListener('color-changed', spy);
      const { x, y } = middleOfNode(hue);
      hue.dispatchEvent(new FakeMouseEvent('mousedown', { pageX: x + 10, pageY: y }));
      hue.dispatchEvent(new FakeMouseEvent('mousemove', { pageX: x + 20, pageY: y }));
      hue.dispatchEvent(new FakeMouseEvent('mouseup', { pageX: x + 20, pageY: y }));
      expect(spy.callCount).to.equal(2);
    });

    it('should dispatch color-changed event on touchstart', () => {
      const spy = sinon.spy();
      picker.addEventListener('color-changed', spy);
      const { x, y } = middleOfNode(saturation);
      saturation.dispatchEvent(new FakeTouchEvent('touchstart', [{ pageX: x + 10, pageY: y }]));
      saturation.dispatchEvent(new FakeTouchEvent('touchend', [{ pageX: x + 10, pageY: y }]));
      expect(spy.callCount).to.equal(1);
    });

    it('should dispatch color-changed event on touchmove', () => {
      const spy = sinon.spy();
      picker.addEventListener('color-changed', spy);
      const { x, y } = middleOfNode(saturation);
      saturation.dispatchEvent(new FakeTouchEvent('touchstart', [{ pageX: x + 10, pageY: y }]));
      saturation.dispatchEvent(new FakeTouchEvent('touchmove', [{ pageX: x + 20, pageY: y }]));
      saturation.dispatchEvent(new FakeTouchEvent('touchend', [{ pageX: x + 20, pageY: y }]));
      expect(spy.callCount).to.equal(2);
    });

    it('should dispatch color-changed event on alpha interaction', () => {
      const spy = sinon.spy();
      picker.addEventListener('color-changed', spy);
      const { x, y } = middleOfNode(alpha);
      alpha.dispatchEvent(new FakeTouchEvent('touchstart', [{ pageX: x, pageY: y }]));
      alpha.dispatchEvent(new FakeTouchEvent('touchend', [{ pageX: x, pageY: y }]));
      expect(spy.callCount).to.equal(1);
    });

    it('should not dispatch event when hue changes for black', () => {
      picker.color = { r: 0, g: 0, b: 0, a: 1 };
      const spy = sinon.spy();
      picker.addEventListener('color-changed', spy);
      const { x, y } = middleOfNode(hue);
      hue.dispatchEvent(new FakeTouchEvent('touchstart', [{ pageX: x + 10, pageY: y }]));
      hue.dispatchEvent(new FakeTouchEvent('touchmove', [{ pageX: x + 20, pageY: y }]));
      hue.dispatchEvent(new FakeTouchEvent('touchend', [{ pageX: x + 20, pageY: y }]));
      expect(spy.callCount).to.equal(0);
    });

    it('should not react to mouse events during a touch interaction', () => {
      picker.color = { r: 0, g: 0, b: 255, a: 1 };
      const spy = sinon.spy();
      picker.addEventListener('color-changed', spy);
      const { left, top, height } = hue.getBoundingClientRect();
      const y = top + height / 2;
      hue.dispatchEvent(new FakeTouchEvent('touchstart', [{ pageX: left, pageY: y }])); // 1 (#ff0000)
      hue.dispatchEvent(new FakeTouchEvent('touchmove', [{ pageX: left + 50, pageY: y }])); // 2 (#00ffff)
      // Should be skipped
      hue.dispatchEvent(new FakeMouseEvent('mousedown', { pageX: left + 65, pageY: y })); // 3
      hue.dispatchEvent(new FakeMouseEvent('mousemove', { pageX: left + 125, pageY: y })); // 4
      hue.dispatchEvent(new FakeTouchEvent('touchend', []));
      expect(spy.callCount).to.equal(2);
    });

    ['touchend', 'touchcancel'].forEach((endEvent) => {
      it(`should accept mouse input after ${endEvent}`, () => {
        picker.color = { r: 0, g: 0, b: 255, a: 1 };
        const spy = sinon.spy();
        picker.addEventListener('color-changed', spy);
        const { left, top, width, height } = hue.getBoundingClientRect();
        const pageY = top + height / 2;
        const pageX = left + width / 2;
        hue.dispatchEvent(new FakeTouchEvent('touchstart', [{ pageX, pageY }]));
        hue.dispatchEvent(new FakeTouchEvent(endEvent, []));
        hue.dispatchEvent(new FakeMouseEvent('mousedown', { pageX: left + width / 4, pageY }));
        hue.dispatchEvent(new FakeMouseEvent('mouseup', { pageX: left + width / 4, pageY }));
        expect(spy.callCount).to.equal(2);
      });
    });

    it('should not reset hue after saturation is changed', () => {
      picker.color = { r: 0, g: 0, b: 0, a: 1 };

      const { x: hx, y: hy } = middleOfNode(hue);
      hue.dispatchEvent(new FakeTouchEvent('touchstart', [{ pageX: hx, pageY: hy }]));
      hue.dispatchEvent(new FakeTouchEvent('touchend', [{ pageX: hx, pageY: hy }]));

      const { x: sx, y: sy } = middleOfNode(saturation);
      saturation.dispatchEvent(new FakeTouchEvent('touchstart', [{ pageX: sx, pageY: sy }]));
      saturation.dispatchEvent(new FakeTouchEvent('touchend', [{ pageX: sx, pageY: sy }]));

      expect(picker.color).to.deep.equal({ r: 64, g: 128, b: 128, a: 1 });
    });
  });
});
