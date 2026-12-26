// Форк «engraving CRM» (на основе today CRM, AGPL-3.0-only): перетаскивание холста доски мышкой, как в amoCRM.
// Захват пустого места доски левой кнопкой двигает доску по горизонтали. Карточки, кнопки, поля и полосы
// прокрутки не трогаются: карточка по-прежнему переносится (board-drag.js), щелчок без движения работает как раньше.
import { useEffect } from 'react';

const THRESHOLD = 5;
const SKIP = 'a,button,input,select,textarea,label,[role="button"],[contenteditable="true"]';

export function useBoardPan() {
  useEffect(() => {
    let state = null;

    const stop = () => {
      state = null;
      document.body.classList.remove('board-panning');
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', stop);
      window.removeEventListener('pointercancel', stop);
      window.removeEventListener('blur', stop);
      document.removeEventListener('visibilitychange', onHidden);
    };
    function onHidden() {
      if (document.visibilityState === 'hidden') stop();
    }
    function onMove(e) {
      const s = state;
      if (!s) return;
      // кнопку отпустили за окном браузера: панораму заканчиваем
      if (e.buttons === 0) {
        stop();
        return;
      }
      const dx = e.clientX - s.startX;
      if (!s.active) {
        if (Math.abs(dx) < THRESHOLD) return;
        s.active = true;
        document.body.classList.add('board-panning');
      }
      s.board.scrollLeft = s.startLeft - dx;
    }
    function onDown(e) {
      if (e.button !== 0 || e.pointerType !== 'mouse') return;
      if (state) stop();
      const target = e.target instanceof Element ? e.target : null;
      const board = target?.closest('.board');
      if (!board) return;
      if (target.closest('[data-board-item]')) return; // карточка — это перенос сделки
      if (target.closest(SKIP)) return; // кнопки и поля
      // полосы прокрутки самой доски — за пределами клиентской области
      const r = board.getBoundingClientRect();
      if (e.clientX >= r.left + board.clientWidth || e.clientY >= r.top + board.clientHeight) return;
      state = { board, startX: e.clientX, startLeft: board.scrollLeft, active: false };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', stop);
      window.addEventListener('pointercancel', stop);
      window.addEventListener('blur', stop);
      document.addEventListener('visibilitychange', onHidden);
    }

    document.addEventListener('pointerdown', onDown);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      stop();
    };
  }, []);
}
