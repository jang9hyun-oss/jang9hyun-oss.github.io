/* ============================================================
   FS PRIME · 2027 프라임 신년회 네컷 — 공용 프레임 렌더러
   프레임 테마 4종 × 레이아웃 2종을 Canvas 위에 그립니다.
   (사파리 웹페이지와 피클 미니앱이 같은 코드를 씁니다)
   ============================================================ */
(function (global) {
  'use strict';

  var FONT = "'Jua', 'Pretendard', 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif";

  /* ---------- 레이아웃 (디자인 좌표 기준) ---------- */
  var LAYOUTS = {
    grid: {
      id: 'grid', name: '2×2 격자', W: 1600, H: 2000,
      grid: { x: 56, y: 252, w: 728, h: 728, gapX: 32, gapY: 32, cols: 2, rows: 2 },
      header: { x: 56, y: 0, w: 1488, h: 252 },
      footer: { x: 56, y: 1740, w: 1488, h: 260 }
    },
    strip: {
      id: 'strip', name: '1×4 스트립', W: 720, H: 2880,
      grid: { x: 44, y: 160, w: 632, h: 632, gapX: 0, gapY: 16, cols: 1, rows: 4 },
      header: { x: 44, y: 0, w: 632, h: 160 },
      footer: { x: 44, y: 2736, w: 632, h: 144 }
    }
  };

  var THEME_LIST = [
    { id: 'cream', name: '크림 & 코랄', logo: '양 로고', bg: '#FFF9F2', accent: '#F04E43', ink: '#3B2B25', swatch: ['#FFF9F2', '#F04E43', '#FFD9CF'] },
    { id: 'coral', name: '코랄 레드', logo: '양 로고', bg: '#F04E43', accent: '#FFF6EC', ink: '#FFFFFF', swatch: ['#F04E43', '#FFF9F2', '#FF8A7F'] },
    { id: 'green', name: '딥그린 풋살', logo: '팀 엠블럼', bg: '#0D3A24', accent: '#F5C451', ink: '#F7FBF8', swatch: ['#0D3A24', '#F5C451', '#2E7D52'] },
    { id: 'black', name: '블랙 & 골드', logo: '팀 엠블럼', bg: '#111315', accent: '#F5C451', ink: '#F2E9D5', swatch: ['#111315', '#F5C451', '#5A4A22'] }
  ];

  /* ---------- 작은 도형 헬퍼 ---------- */
  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function sparkle(ctx, cx, cy, r, color, alpha) {
    ctx.save();
    ctx.globalAlpha *= (alpha == null ? 1 : alpha);
    ctx.fillStyle = color;
    ctx.beginPath();
    for (var i = 0; i < 8; i++) {
      var a = -Math.PI / 2 + i * Math.PI / 4;
      var rad = (i % 2 === 0) ? r : r * 0.3;
      var px = cx + Math.cos(a) * rad, py = cy + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function heart(ctx, cx, cy, s, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(cx, cy + s * 0.95);
    ctx.bezierCurveTo(cx - s * 1.5, cy - s * 0.1, cx - s * 0.85, cy - s * 1.05, cx, cy - s * 0.42);
    ctx.bezierCurveTo(cx + s * 0.85, cy - s * 1.05, cx + s * 1.5, cy - s * 0.1, cx, cy + s * 0.95);
    ctx.fill();
    ctx.restore();
  }

  function diamond(ctx, cx, cy, r, color, alpha) {
    ctx.save();
    ctx.globalAlpha *= (alpha == null ? 1 : alpha);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(cx, cy - r); ctx.lineTo(cx + r, cy); ctx.lineTo(cx, cy + r); ctx.lineTo(cx - r, cy);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function setShadow(ctx, on, color, blur, oy) {
    ctx.shadowColor = on ? color : 'transparent';
    ctx.shadowBlur = on ? blur : 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = on ? oy : 0;
  }

  /* ---------- 사진 맞춤 그리기 (cover crop, 거울 모드 지원) ---------- */
  function drawCover(ctx, src, sw, sh, dx, dy, dw, dh, mirror) {
    if (!src || !sw || !sh) return;
    var sc = Math.max(dw / sw, dh / sh);
    var cw = dw / sc, ch = dh / sc;
    var sx = (sw - cw) / 2;
    var sy = (sh - ch) * 0.42; // 얼굴이 위쪽에 오는 경우가 많아 살짝 위로
    ctx.save();
    if (mirror) {
      ctx.translate(dx + dw, dy);
      ctx.scale(-1, 1);
      ctx.drawImage(src, sx, sy, cw, ch, 0, 0, dw, dh);
    } else {
      ctx.drawImage(src, sx, sy, cw, ch, dx, dy, dw, dh);
    }
    ctx.restore();
  }

  /* ---------- 빈 칸(사진 없음) ---------- */
  var PH = {
    cream: { bg: '#FFEFE4', stroke: '#F0B5A8', text: '#B98778', numBg: '#F04E43', numText: '#FFFFFF' },
    coral: { bg: 'rgba(255,255,255,0.16)', stroke: 'rgba(255,255,255,0.62)', text: 'rgba(255,255,255,0.9)', numBg: '#FFF9F2', numText: '#F04E43' },
    green: { bg: 'rgba(0,0,0,0.26)', stroke: 'rgba(245,196,81,0.55)', text: '#C5DDCD', numBg: '#F5C451', numText: '#0D3A24' },
    black: { bg: '#17181C', stroke: 'rgba(245,196,81,0.42)', text: '#A2916E', numBg: '#F5C451', numText: '#111315' }
  };

  function drawPlaceholder(ctx, r, i, o, themeId) {
    var p = PH[themeId] || PH.cream;
    var rad = LAYOUTS[o.layout].id === 'grid' ? 14 : 12;
    ctx.save();
    rr(ctx, r.x, r.y, r.w, r.h, rad);
    ctx.fillStyle = p.bg;
    ctx.fill();
    ctx.setLineDash([12, 10]);
    ctx.lineWidth = 3;
    ctx.strokeStyle = p.stroke;
    ctx.stroke();
    ctx.setLineDash([]);

    var cx = r.x + r.w / 2, cy = r.y + r.h / 2;
    var label = (o.placeholderText === undefined) ? '사진을 채워 주세요' : o.placeholderText;
    if (label !== '') {
      var pr = Math.min(46, r.w * 0.11);
      ctx.beginPath();
      ctx.arc(cx, cy - pr * 0.95, pr, 0, Math.PI * 2);
      ctx.fillStyle = p.numBg;
      ctx.fill();
      ctx.fillStyle = p.numText;
      ctx.font = Math.round(pr * 1.12) + 'px ' + FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), cx, cy - pr * 0.8);
      ctx.fillStyle = p.text;
      ctx.font = Math.round(Math.min(30, r.w * 0.07)) + 'px ' + FONT;
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(label, cx, cy + pr * 1.25);
    }
    ctx.restore();
  }

  /* ============================================================
     테마 1 · 크림 & 코랄 (양 로고)
     ============================================================ */
  var cream = {
    bg: function (ctx, L) {
      var W = L.W, H = L.H;
      ctx.fillStyle = '#FFF9F2'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#FFEFE2';
      ctx.beginPath(); ctx.arc(-50, 20, 260, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(W + 70, H - 10, 300, 0, 7); ctx.fill();
      ctx.fillStyle = '#FFE9DC';
      ctx.beginPath(); ctx.arc(W - 110, 120, 110, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(96, H - 130, 100, 0, 7); ctx.fill();
    },
    cellBack: function (ctx, r, L, o) {
      ctx.save();
      setShadow(ctx, o.shadows !== false, 'rgba(150,80,55,0.16)', 26, 10);
      ctx.fillStyle = '#FFFFFF';
      rr(ctx, r.x - 14, r.y - 14, r.w + 28, r.h + 28, L.id === 'grid' ? 26 : 20);
      ctx.fill();
      ctx.restore();
      rr(ctx, r.x - 14, r.y - 14, r.w + 28, r.h + 28, L.id === 'grid' ? 26 : 20);
      ctx.strokeStyle = '#F6C7BE'; ctx.lineWidth = 3; ctx.stroke();
    },
    cellPost: function (ctx, r, L) {
      rr(ctx, r.x, r.y, r.w, r.h, L.id === 'grid' ? 14 : 11);
      ctx.strokeStyle = 'rgba(240,78,67,0.18)'; ctx.lineWidth = 2; ctx.stroke();
    },
    header: function (ctx, L, o) {
      var cx = L.W / 2;
      if (L.id === 'grid') {
        var lh = 104, lw = lh * (1193 / 542);
        ctx.drawImage(o.logos.prime, cx - lw / 2, 24, lw, lh);
        ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
        ctx.fillStyle = '#F04E43';
        ctx.font = '54px ' + FONT;
        ctx.fillText('2027 프라임 신년회', cx, 190);
        sparkle(ctx, cx - 292, 172, 15, '#F04E43', 0.85);
        sparkle(ctx, cx + 292, 172, 15, '#F04E43', 0.85);
        ctx.fillStyle = '#A8877A';
        ctx.font = '27px ' + FONT;
        ctx.fillText('2027.01.23 - 24', cx, 230);
      } else {
        var sh = 72, sw = sh * (1193 / 542);
        ctx.drawImage(o.logos.prime, 52, 42, sw, sh);
        ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
        ctx.fillStyle = '#F04E43'; ctx.font = '39px ' + FONT;
        ctx.fillText('2027 프라임 신년회', 238, 79);
        ctx.fillStyle = '#A8877A'; ctx.font = '22px ' + FONT;
        ctx.fillText('2027.01.23 - 24', 240, 113);
        sparkle(ctx, 668, 62, 10, '#F04E43', 0.8);
      }
    },
    footer: function (ctx, L, o) {
      var f = L.footer, cx = L.W / 2;
      ctx.save();
      ctx.strokeStyle = '#F2C4B8'; ctx.lineWidth = 3; ctx.setLineDash([12, 12]);
      ctx.beginPath(); ctx.moveTo(f.x + 40, f.y + 44); ctx.lineTo(f.x + f.w - 40, f.y + 44); ctx.stroke();
      ctx.restore();
      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      if (L.id === 'grid') {
        ctx.fillStyle = '#F04E43'; ctx.font = '46px ' + FONT;
        ctx.fillText('2027.01.23 - 24', cx, f.y + 114);
        ctx.fillStyle = '#A8877A'; ctx.font = '30px ' + FONT;
        ctx.fillText('FS PRIME · OHOO HOUSE', cx, f.y + 166);
        heart(ctx, cx - 236, f.y + 154, 11, '#F6A79D');
        heart(ctx, cx + 236, f.y + 154, 11, '#F6A79D');
      } else {
        ctx.fillStyle = '#F04E43'; ctx.font = '31px ' + FONT;
        ctx.fillText('2027.01.23 - 24', cx, f.y + 80);
        ctx.fillStyle = '#A8877A'; ctx.font = '21px ' + FONT;
        ctx.fillText('FS PRIME · OHOO HOUSE', cx, f.y + 116);
      }
    },
    overlay: function (ctx, L) {
      var i1 = L.id === 'grid' ? 16 : 12;
      rr(ctx, i1, i1, L.W - i1 * 2, L.H - i1 * 2, L.id === 'grid' ? 40 : 30);
      ctx.strokeStyle = '#F5BDB2'; ctx.lineWidth = 3; ctx.stroke();
      var i2 = i1 + 12;
      rr(ctx, i2, i2, L.W - i2 * 2, L.H - i2 * 2, L.id === 'grid' ? 32 : 24);
      ctx.strokeStyle = 'rgba(240,78,67,0.18)'; ctx.lineWidth = 2; ctx.stroke();
    }
  };

  /* ============================================================
     테마 2 · 코랄 레드 (양 로고)
     ============================================================ */
  var coral = {
    bg: function (ctx, L) {
      var W = L.W, H = L.H;
      ctx.fillStyle = '#F04E43'; ctx.fillRect(0, 0, W, H);
      ctx.save();
      ctx.globalAlpha = 0.055; ctx.fillStyle = '#FFFFFF';
      var step = L.id === 'grid' ? 150 : 90;
      ctx.translate(W / 2, H / 2); ctx.rotate(-Math.PI / 9); ctx.translate(-W, -H);
      for (var x = -W; x < W * 2; x += step * 2) ctx.fillRect(x, -H, step, H * 3);
      ctx.restore();
      ctx.fillStyle = 'rgba(255,255,255,0.07)';
      ctx.beginPath(); ctx.arc(-60, 40, 280, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(W + 90, H - 40, 320, 0, 7); ctx.fill();
    },
    cellBack: function (ctx, r, L, o) {
      ctx.save();
      setShadow(ctx, o.shadows !== false, 'rgba(110,15,10,0.32)', 28, 12);
      ctx.fillStyle = '#FFF9F2';
      rr(ctx, r.x - 14, r.y - 14, r.w + 28, r.h + 28, L.id === 'grid' ? 26 : 20);
      ctx.fill();
      ctx.restore();
    },
    cellPost: function (ctx, r, L) {
      rr(ctx, r.x, r.y, r.w, r.h, L.id === 'grid' ? 14 : 11);
      ctx.strokeStyle = 'rgba(240,78,67,0.25)'; ctx.lineWidth = 2; ctx.stroke();
    },
    header: function (ctx, L, o) {
      var cx = L.W / 2;
      if (L.id === 'grid') {
        ctx.save();
        ctx.translate(cx, 72); ctx.rotate(-0.035);
        setShadow(ctx, o.shadows !== false, 'rgba(110,15,10,0.3)', 20, 8);
        ctx.fillStyle = '#FFF9F2';
        rr(ctx, -216, -57, 432, 114, 40); ctx.fill();
        ctx.restore();
        ctx.save();
        ctx.translate(cx, 70); ctx.rotate(-0.035);
        var lh = 74, lw = lh * (1193 / 542);
        ctx.drawImage(o.logos.prime, -lw / 2, -lh / 2, lw, lh);
        ctx.restore();
        ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
        ctx.fillStyle = '#FFFFFF'; ctx.font = '48px ' + FONT;
        ctx.fillText('2027 프라임 신년회', cx, 192);
        ctx.fillStyle = 'rgba(255,246,236,0.95)'; ctx.font = '24px ' + FONT;
        ctx.fillText('2027.01.23 - 24', cx, 228);
        sparkle(ctx, cx - 280, 180, 14, '#FFF3DC', 0.9);
        sparkle(ctx, cx + 280, 180, 14, '#FFF3DC', 0.9);
      } else {
        ctx.save();
        ctx.translate(112, 80); ctx.rotate(-0.04);
        ctx.fillStyle = '#FFF9F2';
        rr(ctx, -74, -42, 148, 84, 28); ctx.fill();
        var slh = 54, slw = slh * (1193 / 542);
        ctx.drawImage(o.logos.prime, -slw / 2, -slh / 2, slw, slh);
        ctx.restore();
        ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
        ctx.fillStyle = '#FFFFFF'; ctx.font = '37px ' + FONT;
        ctx.fillText('2027 프라임 신년회', 226, 78);
        ctx.fillStyle = 'rgba(255,246,236,0.95)'; ctx.font = '22px ' + FONT;
        ctx.fillText('2027.01.23 - 24', 228, 113);
      }
    },
    footer: function (ctx, L, o) {
      var f = L.footer, cx = L.W / 2;
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 3; ctx.setLineDash([12, 12]);
      ctx.beginPath(); ctx.moveTo(f.x + 40, f.y + 44); ctx.lineTo(f.x + f.w - 40, f.y + 44); ctx.stroke();
      ctx.restore();
      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      if (L.id === 'grid') {
        ctx.fillStyle = '#FFFFFF'; ctx.font = '46px ' + FONT;
        ctx.fillText('2027.01.23 - 24', cx, f.y + 114);
        ctx.fillStyle = 'rgba(255,246,236,0.95)'; ctx.font = '30px ' + FONT;
        ctx.fillText('FS PRIME · OHOO HOUSE', cx, f.y + 166);
        sparkle(ctx, cx - 238, 154 + f.y, 12, '#FFF3DC', 0.9);
        sparkle(ctx, cx + 238, 154 + f.y, 12, '#FFF3DC', 0.9);
      } else {
        ctx.fillStyle = '#FFFFFF'; ctx.font = '31px ' + FONT;
        ctx.fillText('2027.01.23 - 24', cx, f.y + 80);
        ctx.fillStyle = 'rgba(255,246,236,0.95)'; ctx.font = '21px ' + FONT;
        ctx.fillText('FS PRIME · OHOO HOUSE', cx, f.y + 116);
      }
    },
    overlay: function (ctx, L) {
      var i1 = L.id === 'grid' ? 18 : 13;
      rr(ctx, i1, i1, L.W - i1 * 2, L.H - i1 * 2, L.id === 'grid' ? 42 : 30);
      ctx.strokeStyle = 'rgba(255,255,255,0.82)'; ctx.lineWidth = 4; ctx.setLineDash([16, 14]); ctx.stroke();
      ctx.setLineDash([]);
    }
  };

  /* ============================================================
     테마 3 · 딥그린 풋살 (팀 엠블럼)
     ============================================================ */
  var green = {
    bg: function (ctx, L) {
      var W = L.W, H = L.H;
      ctx.fillStyle = '#0D3A24'; ctx.fillRect(0, 0, W, H);
      var sw = L.id === 'grid' ? 200 : 90;
      ctx.fillStyle = 'rgba(255,255,255,0.03)';
      for (var x = 0; x < W; x += sw * 2) ctx.fillRect(x, 0, sw, H);
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.13)'; ctx.lineWidth = L.id === 'grid' ? 4 : 3;
      rr(ctx, 30, 30, W - 60, H - 60, L.id === 'grid' ? 44 : 30); ctx.stroke();
      var cx = W / 2, cy = H / 2;
      ctx.beginPath(); ctx.moveTo(30, cy); ctx.lineTo(W - 30, cy); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy, L.id === 'grid' ? 340 : 170, 0, 7); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.beginPath(); ctx.arc(cx, cy, 10, 0, 7); ctx.fill();
      var cr = L.id === 'grid' ? 90 : 52;
      ctx.beginPath(); ctx.moveTo(30 + cr, 30); ctx.arc(30, 30, cr, 0, Math.PI / 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(W - 30 - cr, 30); ctx.arc(W - 30, 30, cr, Math.PI / 2, Math.PI); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(30 + cr, H - 30); ctx.arc(30, H - 30, cr, -Math.PI / 2, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(W - 30 - cr, H - 30); ctx.arc(W - 30, H - 30, cr, Math.PI, Math.PI * 1.5); ctx.stroke();
      ctx.restore();
    },
    cellBack: function (ctx, r, L, o) {
      ctx.save();
      setShadow(ctx, o.shadows !== false, 'rgba(0,0,0,0.45)', 24, 10);
      ctx.fillStyle = '#0A2E1C';
      rr(ctx, r.x - 6, r.y - 6, r.w + 12, r.h + 12, L.id === 'grid' ? 18 : 14);
      ctx.fill();
      ctx.restore();
    },
    cellPost: function (ctx, r, L) {
      rr(ctx, r.x, r.y, r.w, r.h, L.id === 'grid' ? 12 : 10);
      ctx.strokeStyle = '#F5C451'; ctx.lineWidth = 4; ctx.stroke();
      rr(ctx, r.x - 5, r.y - 5, r.w + 10, r.h + 10, L.id === 'grid' ? 16 : 13);
      ctx.strokeStyle = 'rgba(245,196,81,0.28)'; ctx.lineWidth = 2; ctx.stroke();
    },
    header: function (ctx, L, o) {
      var cx = L.W / 2;
      if (L.id === 'grid') {
        var eh = 130, ew = eh * (960 / 1450);
        ctx.drawImage(o.logos.emblem, cx - ew / 2, 8, ew, eh);
        ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
        ctx.fillStyle = '#F5C451'; ctx.font = '44px ' + FONT;
        ctx.fillText('FS PRIME · 2027 신년회', cx, 188);
        ctx.fillStyle = '#A9D6B9'; ctx.font = '24px ' + FONT;
        ctx.fillText('2027.01.23 - 24', cx, 227);
        sparkle(ctx, cx - 300, 172, 13, '#F5C451', 0.75);
        sparkle(ctx, cx + 300, 172, 13, '#F5C451', 0.75);
      } else {
        var seh = 96, sew = seh * (960 / 1450);
        ctx.drawImage(o.logos.emblem, 46, 32, sew, seh);
        ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
        ctx.fillStyle = '#F5C451'; ctx.font = '32px ' + FONT;
        ctx.fillText('FS PRIME · 2027 신년회', 124, 76);
        ctx.fillStyle = '#A9D6B9'; ctx.font = '21px ' + FONT;
        ctx.fillText('2027.01.23 - 24', 126, 112);
      }
    },
    footer: function (ctx, L, o) {
      var f = L.footer, cx = L.W / 2;
      ctx.save();
      ctx.strokeStyle = 'rgba(245,196,81,0.5)'; ctx.lineWidth = 2.5;
      var gap = L.id === 'grid' ? 30 : 18;
      ctx.beginPath(); ctx.moveTo(f.x + 30, f.y + 44); ctx.lineTo(cx - gap, f.y + 44);
      ctx.moveTo(cx + gap, f.y + 44); ctx.lineTo(f.x + f.w - 30, f.y + 44); ctx.stroke();
      ctx.restore();
      diamond(ctx, cx, f.y + 44, L.id === 'grid' ? 11 : 8, '#F5C451', 0.95);
      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      if (L.id === 'grid') {
        ctx.fillStyle = '#EAF6EE'; ctx.font = '34px ' + FONT;
        ctx.fillText('OHOO HOUSE · 2027.01.23 - 24', cx, f.y + 116);
        ctx.fillStyle = '#F5C451'; ctx.font = '26px ' + FONT;
        ctx.fillText("FS PRIME · SEOUL WOMEN'S FUTSAL CLUB", cx, f.y + 168);
      } else {
        ctx.fillStyle = '#EAF6EE'; ctx.font = '25px ' + FONT;
        ctx.fillText('OHOO HOUSE · 2027.01.23 - 24', cx, f.y + 74);
        ctx.fillStyle = '#F5C451'; ctx.font = '18px ' + FONT;
        ctx.fillText("FS PRIME · SEOUL WOMEN'S FUTSAL CLUB", cx, f.y + 110);
      }
    },
    overlay: function (ctx, L) {
      var i1 = L.id === 'grid' ? 16 : 11;
      rr(ctx, i1, i1, L.W - i1 * 2, L.H - i1 * 2, L.id === 'grid' ? 40 : 28);
      ctx.strokeStyle = 'rgba(245,196,81,0.55)'; ctx.lineWidth = 2.5; ctx.stroke();
    }
  };

  /* ============================================================
     테마 4 · 블랙 & 골드 (팀 엠블럼)
     ============================================================ */
  var black = {
    bg: function (ctx, L) {
      var W = L.W, H = L.H;
      var g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#191B20'); g.addColorStop(0.5, '#111315'); g.addColorStop(1, '#0B0C0E');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      var rg = ctx.createRadialGradient(W / 2, 60, 10, W / 2, 60, W * 0.6);
      rg.addColorStop(0, 'rgba(245,196,81,0.17)'); rg.addColorStop(1, 'rgba(245,196,81,0)');
      ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
      var k = L.id === 'grid' ? 1 : 0.6;
      var pts = [[0.1, 0.07], [0.9, 0.055], [0.19, 0.955], [0.83, 0.945], [0.5, 0.028], [0.045, 0.5], [0.955, 0.5]];
      for (var i = 0; i < pts.length; i++) {
        sparkle(ctx, W * pts[i][0], H * pts[i][1], (i % 2 ? 10 : 15) * k, '#F5C451', 0.5);
      }
    },
    cellBack: function (ctx, r, L, o) {
      ctx.save();
      setShadow(ctx, o.shadows !== false, 'rgba(0,0,0,0.62)', 26, 12);
      ctx.fillStyle = '#0A0B0D';
      rr(ctx, r.x - 7, r.y - 7, r.w + 14, r.h + 14, L.id === 'grid' ? 16 : 13);
      ctx.fill();
      ctx.restore();
    },
    cellPost: function (ctx, r, L) {
      rr(ctx, r.x, r.y, r.w, r.h, L.id === 'grid' ? 10 : 8);
      ctx.strokeStyle = '#E7BC5B'; ctx.lineWidth = 3.5; ctx.stroke();
    },
    header: function (ctx, L, o) {
      var cx = L.W / 2;
      if (L.id === 'grid') {
        var eh = 126, ew = eh * (960 / 1450);
        ctx.drawImage(o.logos.emblem, cx - ew / 2, 8, ew, eh);
        ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
        var tg = ctx.createLinearGradient(0, 150, 0, 196);
        tg.addColorStop(0, '#FCEBC0'); tg.addColorStop(0.55, '#F5C451'); tg.addColorStop(1, '#C99B3E');
        ctx.fillStyle = tg; ctx.font = '45px ' + FONT;
        ctx.fillText('FS PRIME · 2027 신년회', cx, 188);
        ctx.fillStyle = '#BFA76E'; ctx.font = '24px ' + FONT;
        ctx.fillText('2027.01.23 - 24', cx, 227);
        sparkle(ctx, cx - 300, 172, 12, '#F5C451', 0.7);
        sparkle(ctx, cx + 300, 172, 12, '#F5C451', 0.7);
      } else {
        var seh = 94, sew = seh * (960 / 1450);
        ctx.drawImage(o.logos.emblem, 48, 33, sew, seh);
        ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
        var sg = ctx.createLinearGradient(0, 48, 0, 80);
        sg.addColorStop(0, '#FCEBC0'); sg.addColorStop(1, '#D2A94B');
        ctx.fillStyle = sg; ctx.font = '32px ' + FONT;
        ctx.fillText('FS PRIME · 2027 신년회', 128, 76);
        ctx.fillStyle = '#BFA76E'; ctx.font = '21px ' + FONT;
        ctx.fillText('2027.01.23 - 24', 130, 112);
      }
    },
    footer: function (ctx, L, o) {
      var f = L.footer, cx = L.W / 2;
      ctx.save();
      ctx.strokeStyle = 'rgba(245,196,81,0.45)'; ctx.lineWidth = 2;
      var gap = L.id === 'grid' ? 30 : 18;
      ctx.beginPath(); ctx.moveTo(f.x + 30, f.y + 44); ctx.lineTo(cx - gap, f.y + 44);
      ctx.moveTo(cx + gap, f.y + 44); ctx.lineTo(f.x + f.w - 30, f.y + 44); ctx.stroke();
      ctx.restore();
      diamond(ctx, cx, f.y + 44, L.id === 'grid' ? 10 : 7, '#F5C451', 0.95);
      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      if (L.id === 'grid') {
        var fg = ctx.createLinearGradient(0, f.y + 82, 0, f.y + 122);
        fg.addColorStop(0, '#FCEBC0'); fg.addColorStop(1, '#D2A94B');
        ctx.fillStyle = fg; ctx.font = '36px ' + FONT;
        ctx.fillText('OHOO HOUSE · 2027.01.23 - 24', cx, f.y + 116);
        ctx.fillStyle = '#A8945F'; ctx.font = '25px ' + FONT;
        ctx.fillText('FS PRIME · 2027 신년회', cx, f.y + 168);
      } else {
        ctx.fillStyle = '#F0CE84'; ctx.font = '25px ' + FONT;
        ctx.fillText('OHOO HOUSE · 2027.01.23 - 24', cx, f.y + 74);
        ctx.fillStyle = '#A8945F'; ctx.font = '19px ' + FONT;
        ctx.fillText('FS PRIME · 2027 신년회', cx, f.y + 110);
      }
    },
    overlay: function (ctx, L) {
      var i1 = L.id === 'grid' ? 16 : 11;
      rr(ctx, i1, i1, L.W - i1 * 2, L.H - i1 * 2, L.id === 'grid' ? 38 : 28);
      ctx.strokeStyle = 'rgba(245,196,81,0.7)'; ctx.lineWidth = 2.5; ctx.stroke();
      var i2 = i1 + 12;
      rr(ctx, i2, i2, L.W - i2 * 2, L.H - i2 * 2, L.id === 'grid' ? 28 : 20);
      ctx.strokeStyle = 'rgba(245,196,81,0.28)'; ctx.lineWidth = 1.5; ctx.stroke();
      if (L.id === 'grid') {
        diamond(ctx, i2, i2, 9, '#F5C451', 0.8);
        diamond(ctx, L.W - i2, i2, 9, '#F5C451', 0.8);
        diamond(ctx, i2, L.H - i2, 9, '#F5C451', 0.8);
        diamond(ctx, L.W - i2, L.H - i2, 9, '#F5C451', 0.8);
      }
    }
  };

  var PAINTERS = { cream: cream, coral: coral, green: green, black: black };

  /* ---------- 칸 위치 계산 ---------- */
  function cellRects(layoutId) {
    var L = LAYOUTS[layoutId], g = L.grid, out = [];
    for (var i = 0; i < 4; i++) {
      var col = i % g.cols, row = Math.floor(i / g.cols);
      out.push({
        x: g.x + col * (g.w + g.gapX),
        y: g.y + row * (g.h + g.gapY),
        w: g.w, h: g.h,
        rad: layoutId === 'grid' ? 14 : 10
      });
    }
    return out;
  }

  /**
   * 프레임 한 장을 그립니다.
   * o = {
   *   ctx, W, theme, layout,
   *   cells: [ {src, sw, sh} | null, ... 4개 ],
   *   logos: {prime, emblem},
   *   mirror: bool, placeholderText: string, shadows: bool
   * }
   */
  function paint(o) {
    var L = LAYOUTS[o.layout] || LAYOUTS.grid;
    var ctx = o.ctx;
    var W = o.W;
    var k = W / L.W;
    var H = Math.round(L.H * k);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.scale(k, k);
    var T = PAINTERS[o.theme] || cream;
    T.bg(ctx, L);
    var rects = cellRects(L.id);
    for (var i = 0; i < 4; i++) {
      var r = rects[i];
      T.cellBack(ctx, r, L, o);
      var c = o.cells && o.cells[i];
      if (c && c.src && c.sw && c.sh) {
        ctx.save();
        rr(ctx, r.x, r.y, r.w, r.h, r.rad);
        ctx.clip();
        drawCover(ctx, c.src, c.sw, c.sh, r.x, r.y, r.w, r.h, !!o.mirror);
        ctx.restore();
        T.cellPost(ctx, r, L);
      } else {
        drawPlaceholder(ctx, r, i, o, o.theme);
      }
    }
    T.header(ctx, L, o);
    T.footer(ctx, L, o);
    T.overlay(ctx, L);
    ctx.restore();
    return { W: W, H: H };
  }

  /** 캔버스 CSS 좌표 → 칸 번호(0~3), 칸 밖이면 -1 */
  function hitCell(layoutId, cssX, cssY, cssW, cssH) {
    var L = LAYOUTS[layoutId], rects = cellRects(layoutId);
    var k = cssW / L.W;
    var x = cssX / k, y = cssY / k;
    for (var i = 0; i < 4; i++) {
      var r = rects[i];
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
    }
    return -1;
  }

  /** 디자인 좌표(칸 번호) → CSS 좌표 사각형 (미니앱의 탭 영역 안내용) */
  function cellCssRect(layoutId, i, cssW) {
    var L = LAYOUTS[layoutId], rects = cellRects(layoutId), r = rects[i];
    var k = cssW / L.W;
    return { x: r.x * k, y: r.y * k, w: r.w * k, h: r.h * k };
  }

  function sizeFor(layoutId, W) {
    var L = LAYOUTS[layoutId] || LAYOUTS.grid;
    return { W: W, H: Math.round(L.H * W / L.W) };
  }

  global.CutCore = {
    FONT: FONT,
    LAYOUTS: LAYOUTS,
    THEME_LIST: THEME_LIST,
    paint: paint,
    cellRects: cellRects,
    hitCell: hitCell,
    cellCssRect: cellCssRect,
    sizeFor: sizeFor
  };
})(typeof window !== 'undefined' ? window : globalThis);
