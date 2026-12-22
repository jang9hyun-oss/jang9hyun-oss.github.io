/* ============================================================
   FS PRIME · 2027 프라임 신년회 네컷 — 공용 프레임 렌더러
   프레임 테마 3종 × 레이아웃 2종을 Canvas 위에 그립니다.
   (사파리 웹페이지와 피클 미니앱이 같은 코드를 씁니다)
   ============================================================ */
(function (global) {
  'use strict';

  // 크림 & 베이지 테마: Black Han Sans / 딥그린·블랙&골드 테마: Space Grotesk Bold 700
  var FONT_CREAM = "'Black Han Sans', 'Pretendard', 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif";
  var FONT_SPORT = "700 %SIZE%px 'Space Grotesk', 'Pretendard', 'Apple SD Gothic Neo', sans-serif";
  var FONT_UI = "'Pretendard', 'Apple SD Gothic Neo', 'Noto Sans KR', -apple-system, BlinkMacSystemFont, sans-serif";
  var FONT_DATE = "'Pretendard', 'Apple SD Gothic Neo', 'Noto Sans KR', -apple-system, BlinkMacSystemFont, sans-serif";

  /* 자간을 준 글자를 가운데 정렬로 그립니다 (캔버스 letterSpacing 미지원 브라우저 대비) */
  function drawSpaced(ctx, text, cx, y, spacing) {
    var widths = [], total = 0, i, w;
    for (i = 0; i < text.length; i++) {
      w = ctx.measureText(text[i]).width;
      widths.push(w); total += w;
    }
    total += spacing * (text.length - 1);
    var x = cx - total / 2;
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    for (i = 0; i < text.length; i++) {
      ctx.fillText(text[i], x, y);
      x += widths[i] + spacing;
    }
    ctx.textAlign = 'center';
  }

  /* 여러 색의 글자를 이어 붙여 가운데 정렬로 그립니다 (2027 검정 + 프라임 신년회 코랄) */
  function drawTwoTone(ctx, parts, cx, y) {
    var total = 0, i;
    for (i = 0; i < parts.length; i++) total += ctx.measureText(parts[i].text).width;
    var x = cx - total / 2;
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    for (i = 0; i < parts.length; i++) {
      ctx.fillStyle = parts[i].color;
      ctx.fillText(parts[i].text, x, y);
      x += ctx.measureText(parts[i].text).width;
    }
    ctx.textAlign = 'center';
  }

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
    { id: 'cream', name: '크림 & 베이지', logo: '양 로고', bg: '#F5EFE4', accent: '#F04E43', ink: '#3B2B25', swatch: ['#F5EFE4', '#F04E43', '#E3D3BC'] },
    { id: 'green', name: '딥그린 풋살', logo: '팀 엠블럼', bg: '#0D3A24', accent: '#F5C451', ink: '#F7FBF8', swatch: ['#0D3A24', '#F5C451', '#2E7D52'] },
    { id: 'black', name: '블랙 & 골드', logo: '팀 엠블럼', bg: '#000000', accent: '#F5C451', ink: '#F2E9D5', swatch: ['#000000', '#F5C451', '#5A4A22'] }
  ];

  /* ---------- 작은 도형 헬퍼 ---------- */
  function rr(ctx, x, y, w, h, r) {
    r = Math.max(0, Math.min(r || 0, w / 2, h / 2));
    if (r <= 0.01) { ctx.beginPath(); ctx.rect(x, y, w, h); return; }
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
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
    cream: { bg: '#FBF7F0', stroke: '#D9C7AE', text: '#9A8468', numBg: '#F04E43', numText: '#FFFFFF' },
    green: { bg: 'rgba(0,0,0,0.26)', stroke: 'rgba(245,196,81,0.55)', text: '#C5DDCD', numBg: '#F5C451', numText: '#0D3A24' },
    black: { bg: '#0B0B0B', stroke: 'rgba(255,255,255,0.32)', text: '#8E8E8E', numBg: '#FFFFFF', numText: '#000000' }
  };

  function drawPlaceholder(ctx, r, i, o, themeId) {
    var p = PH[themeId] || PH.cream;
    ctx.save();
    rr(ctx, r.x, r.y, r.w, r.h, 0);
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
      ctx.font = Math.round(pr * 1.12) + 'px ' + FONT_UI;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), cx, cy - pr * 0.8);
      ctx.fillStyle = p.text;
      ctx.font = Math.round(Math.min(30, r.w * 0.07)) + 'px ' + FONT_UI;
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(label, cx, cy + pr * 1.25);
    }
    ctx.restore();
  }

  /* ---------- 날짜: 프레임 오른쪽 아래 모서리 (고딕/산세리프) ---------- */
  function drawDate(ctx, L, color) {
    var grid = L.id === 'grid';
    ctx.save();
    ctx.fillStyle = color;
    ctx.font = (grid ? '600 30px ' : '600 22px ') + FONT_DATE;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('2027.01.23 - 24', L.W - (grid ? 56 : 44), L.H - (grid ? 46 : 38));
    ctx.restore();
  }

  /* ============================================================
     테마 1 · 크림 & 베이지 (양 로고)
     ============================================================ */
  var cream = {
    bg: function (ctx, L) {
      ctx.fillStyle = '#F5EFE4'; ctx.fillRect(0, 0, L.W, L.H);
    },
    cellBack: function (ctx, r, L, o) {
      ctx.save();
      setShadow(ctx, o.shadows !== false, 'rgba(120,90,55,0.14)', 22, 8);
      ctx.fillStyle = '#FFFFFF';
      rr(ctx, r.x - 12, r.y - 12, r.w + 24, r.h + 24, 0);
      ctx.fill();
      ctx.restore();
      rr(ctx, r.x - 12, r.y - 12, r.w + 24, r.h + 24, 0);
      ctx.strokeStyle = '#E3D3BC'; ctx.lineWidth = 2.5; ctx.stroke();
    },
    cellPost: function (ctx, r, L) {
      rr(ctx, r.x, r.y, r.w, r.h, 0);
      ctx.strokeStyle = 'rgba(90,60,30,0.12)'; ctx.lineWidth = 2; ctx.stroke();
    },
    header: function (ctx, L, o) {
      var cx = L.W / 2;
      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      if (L.id === 'grid') {
        ctx.font = '76px ' + FONT_CREAM;
        drawTwoTone(ctx, [
          { text: '2027 ', color: '#1A1A1A' },
          { text: '프라임 신년회', color: '#F04E43' }
        ], cx, 152);
      } else {
        ctx.font = '50px ' + FONT_CREAM;
        drawTwoTone(ctx, [
          { text: '2027 ', color: '#1A1A1A' },
          { text: '프라임 신년회', color: '#F04E43' }
        ], cx, 98);
      }
    },
    footer: function (ctx, L, o) {
      var f = L.footer, cx = L.W / 2;
      if (L.id === 'grid') {
        var lh = 176, lw = lh * (1193 / 542);
        ctx.drawImage(o.logos.prime, cx - lw / 2, f.y + (f.h - lh) / 2, lw, lh);
      } else {
        var slh = 100, slw = slh * (1193 / 542);
        ctx.drawImage(o.logos.prime, cx - slw / 2, f.y + (f.h - slh) / 2, slw, slh);
      }
    },
    overlay: function (ctx, L) {
      var i1 = L.id === 'grid' ? 18 : 12;
      rr(ctx, i1, i1, L.W - i1 * 2, L.H - i1 * 2, 0);
      ctx.strokeStyle = '#DCC9AE'; ctx.lineWidth = 3; ctx.stroke();
      var i2 = i1 + 10;
      rr(ctx, i2, i2, L.W - i2 * 2, L.H - i2 * 2, 0);
      ctx.strokeStyle = 'rgba(160,120,70,0.16)'; ctx.lineWidth = 1.5; ctx.stroke();
    },
    dateColor: '#000000'
  };

  /* ============================================================
     테마 2 · 딥그린 풋살 (팀 엠블럼)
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
      rr(ctx, 30, 30, W - 60, H - 60, 0); ctx.stroke();
      var cx = W / 2, cy = H / 2;
      ctx.beginPath(); ctx.moveTo(30, cy); ctx.lineTo(W - 30, cy); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy, L.id === 'grid' ? 340 : 170, 0, 7); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.beginPath(); ctx.arc(cx, cy, 10, 0, 7); ctx.fill();
      ctx.restore();
    },
    cellBack: function (ctx, r, L, o) {
      ctx.save();
      setShadow(ctx, o.shadows !== false, 'rgba(0,0,0,0.45)', 24, 10);
      ctx.fillStyle = '#0A2E1C';
      rr(ctx, r.x - 6, r.y - 6, r.w + 12, r.h + 12, 0);
      ctx.fill();
      ctx.restore();
    },
    cellPost: function (ctx, r, L) {
      rr(ctx, r.x, r.y, r.w, r.h, 0);
      ctx.strokeStyle = '#F5C451'; ctx.lineWidth = 4; ctx.stroke();
    },
    header: function (ctx, L, o) {
      var cx = L.W / 2;
      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#F5C451';
      if (L.id === 'grid') {
        ctx.font = FONT_SPORT.replace('%SIZE%', '88');
        drawSpaced(ctx, 'FS PRIME', cx, 154, 9);
      } else {
        ctx.font = FONT_SPORT.replace('%SIZE%', '58');
        drawSpaced(ctx, 'FS PRIME', cx, 100, 6);
      }
    },
    footer: function (ctx, L, o) {
      var f = L.footer, cx = L.W / 2;
      if (L.id === 'grid') {
        var eh = 120, ew = eh * (960 / 1450);
        ctx.drawImage(o.logos.emblem, cx - ew / 2, f.y + (f.h - eh) / 2, ew, eh);
      } else {
        var seh = 80, sew = seh * (960 / 1450);
        ctx.drawImage(o.logos.emblem, cx - sew / 2, f.y + (f.h - seh) / 2, sew, seh);
      }
    },
    overlay: function (ctx, L) {
      var i1 = L.id === 'grid' ? 16 : 11;
      rr(ctx, i1, i1, L.W - i1 * 2, L.H - i1 * 2, 0);
      ctx.strokeStyle = 'rgba(245,196,81,0.55)'; ctx.lineWidth = 2.5; ctx.stroke();
    },
    dateColor: '#000000'
  };

  /* ============================================================
     테마 3 · 블랙 & 골드 (팀 엠블럼)
     — 배경은 순수 검정(#000000), 골드는 상단 FS PRIME 과 하단 엠블럼에만
     ============================================================ */
  var black = {
    bg: function (ctx, L) {
      ctx.fillStyle = '#000000'; ctx.fillRect(0, 0, L.W, L.H);
    },
    cellBack: function (ctx, r, L, o) {
      // 순수 검정 배경 위 — 별도 받침 없이 칸 영역만 잡아 둡니다
      ctx.save();
      ctx.fillStyle = '#000000';
      rr(ctx, r.x, r.y, r.w, r.h, 0);
      ctx.fill();
      ctx.restore();
    },
    cellPost: function (ctx, r, L) {
      rr(ctx, r.x, r.y, r.w, r.h, 0);
      ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 2; ctx.stroke();
    },
    header: function (ctx, L, o) {
      var cx = L.W / 2;
      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      if (L.id === 'grid') {
        var tg = ctx.createLinearGradient(0, 80, 0, 158);
        tg.addColorStop(0, '#FCEBC0'); tg.addColorStop(0.55, '#F5C451'); tg.addColorStop(1, '#C99B3E');
        ctx.fillStyle = tg; ctx.font = FONT_SPORT.replace('%SIZE%', '88');
        drawSpaced(ctx, 'FS PRIME', cx, 154, 9);
      } else {
        var sg = ctx.createLinearGradient(0, 52, 0, 104);
        sg.addColorStop(0, '#FCEBC0'); sg.addColorStop(1, '#D2A94B');
        ctx.fillStyle = sg; ctx.font = FONT_SPORT.replace('%SIZE%', '58');
        drawSpaced(ctx, 'FS PRIME', cx, 100, 6);
      }
    },
    footer: function (ctx, L, o) {
      var f = L.footer, cx = L.W / 2;
      if (L.id === 'grid') {
        var eh = 116, ew = eh * (960 / 1450);
        ctx.drawImage(o.logos.emblem, cx - ew / 2, f.y + (f.h - eh) / 2, ew, eh);
      } else {
        var seh = 78, sew = seh * (960 / 1450);
        ctx.drawImage(o.logos.emblem, cx - sew / 2, f.y + (f.h - seh) / 2, sew, seh);
      }
    },
    overlay: function (ctx, L) {
      // 과한 장식 없이 순수 검정만 유지합니다
    },
    dateColor: '#FFFFFF'
  };

  var PAINTERS = { cream: cream, green: green, black: black };

  /* ---------- 칸 위치 계산 (모든 테마 각진 사각형) ---------- */
  function cellRects(layoutId) {
    var L = LAYOUTS[layoutId], g = L.grid, out = [];
    for (var i = 0; i < 4; i++) {
      var col = i % g.cols, row = Math.floor(i / g.cols);
      out.push({
        x: g.x + col * (g.w + g.gapX),
        y: g.y + row * (g.h + g.gapY),
        w: g.w, h: g.h,
        rad: 0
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
    var T = PAINTERS[o.theme] || cream;  // 삭제된 테마(예: coral) 값은 크림으로 안전 폴백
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
    drawDate(ctx, L, T.dateColor || '#000000');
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
    FONT: FONT_CREAM,
    FONT_CREAM: FONT_CREAM,
    FONT_SPORT: FONT_SPORT,
    FONT_UI: FONT_UI,
    LAYOUTS: LAYOUTS,
    THEME_LIST: THEME_LIST,
    paint: paint,
    cellRects: cellRects,
    hitCell: hitCell,
    cellCssRect: cellCssRect,
    sizeFor: sizeFor
  };
})(typeof window !== 'undefined' ? window : globalThis);
