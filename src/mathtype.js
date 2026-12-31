// LaTeX → đối tượng MathType (bấm đúp sửa được) nhúng trong file Word.
import { autoFence } from './mathfix.js';
import { parseLatex } from './congthuc/latex.js';
import { mathtypeOLE } from './congthuc/mtef-write.js';
import { layout, toWMF, setFont } from './congthuc/layout.js';
import font from './congthuc/font.json';
setFont(font);

const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const EQN = ['if lineDrawn pixelLineWidth 0', 'sum @0 1 0', 'sum 0 0 @1', 'prod @2 1 2', 'prod @3 21600 pixelWidth', 'prod @3 21600 pixelHeight',
  'sum @0 0 1', 'prod @6 1 2', 'prod @7 21600 pixelWidth', 'sum @8 21600 0', 'prod @7 21600 pixelHeight', 'sum @10 21600 0'];
const SHAPETYPE = '<v:shapetype id="_x0000_t75" coordsize="21600,21600" o:spt="75" o:preferrelative="t" path="m@4@5l@4@11@9@11@9@5xe" filled="f" stroked="f">' +
  `<v:stroke joinstyle="miter"/><v:formulas>${EQN.map(e => `<v:f eqn="${e}"/>`).join('')}</v:formulas>` +
  '<v:path o:extrusionok="f" gradientshapeok="t" o:connecttype="rect"/><o:lock v:ext="edit" aspectratio="t"/></v:shapetype>';

/** Bộ tạo công thức MathType cho một file Word. add(tex, pt) trả về XML của một w:r; ném lỗi nếu LaTeX chưa hỗ trợ. */
export function mathTypeWriter(zip, rels) {
  const cache = new Map();
  let n = 0;
  return {
    add(tex, pt) {
      const key = pt + '|' + tex;
      let c = cache.get(key);
      if (!c) {
        const ast = parseLatex(autoFence(tex));
        if (!ast.c.length) throw new Error('Công thức trống');
        c = { g: toWMF(layout(ast, pt)), ole: mathtypeOLE(ast, pt), img: `rIdMtImg${cache.size + 1}` };
        zip.file(`word/media/mathtype${cache.size + 1}.wmf`, c.g.bytes);
        rels.push(`<Relationship Id="${c.img}" Type="${REL}/image" Target="media/mathtype${cache.size + 1}.wmf"/>`);
        cache.set(key, c);
      }
      n++;
      zip.file(`word/embeddings/oleObject${n}.bin`, c.ole);
      rels.push(`<Relationship Id="rIdMtOle${n}" Type="${REL}/oleObject" Target="embeddings/oleObject${n}.bin"/>`);
      const { w, h, depth } = c.g, id = `_x0000_i${2000 + n}`;
      return `<w:r><w:rPr><w:position w:val="${-Math.round(depth * 2)}"/></w:rPr><w:object w:dxaOrig="${Math.round(w * 20)}" w:dyaOrig="${Math.round(h * 20)}">` +
        (n === 1 ? SHAPETYPE : '') +
        `<v:shape id="${id}" type="#_x0000_t75" style="width:${w.toFixed(2)}pt;height:${h.toFixed(2)}pt" o:ole=""><v:imagedata r:id="${c.img}" o:title=""/></v:shape>` +
        `<o:OLEObject Type="Embed" ProgID="Equation.DSMT4" ShapeID="${id}" DrawAspect="Content" ObjectID="_${1700000000 + n}" r:id="rIdMtOle${n}"/></w:object></w:r>`;
    },
  };
}
