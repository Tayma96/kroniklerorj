// Yazı ölçeği tavanı: sistemde büyük yazı seçen oyuncuda yazılar en çok %125 büyür (tasarım düzeni taşmasın).
// React 19 bileşen defaultProps'unu yok saydığı için tavan derleme anında her Text/TextInput'a özellik olarak yazılır.
// Bir ekran kendi maxFontSizeMultiplier'ını (doğrudan ya da {...yayarak}) verirse onunki geçer. Ölçek 1,0 iken hiçbir şey değişmez.
// Kapsam: react-native Text/TextInput (takma adlı içe aktarma dahil), Animated.Text ve createAnimatedComponent(Text|TextInput).
// react-native-svg / Skia yazıları kapsam dışıdır. Denetim: scripts/_smoke/yayin-check.cjs
const OZELLIK = "maxFontSizeMultiplier", TAVAN = 1.25;
const HEDEF = new Set(["Text", "TextInput"]);

module.exports = function yaziTavani({ types: t }) {
  const rnYazisi = (yol, ad) => {
    const b = yol.scope.getBinding(ad);
    if (!b || !b.path.isImportSpecifier()) return false;
    return b.path.parent.source.value === "react-native" && HEDEF.has(b.path.node.imported.name || b.path.node.imported.value);
  };
  const canliNesne = (yol, ad) => {
    const b = yol.scope.getBinding(ad);
    if (!b) return false;
    if (b.path.isImportDefaultSpecifier()) return b.path.parent.source.value === "react-native-reanimated";
    return b.path.isImportSpecifier() && b.path.parent.source.value === "react-native" && b.path.node.imported.name === "Animated";
  };
  const canliYazi = (yol, ad) => {
    const b = yol.scope.getBinding(ad);
    if (!b || !b.path.isVariableDeclarator()) return false;
    const c = b.path.node.init;
    if (!t.isCallExpression(c)) return false;
    const adi = t.isMemberExpression(c.callee) ? c.callee.property.name : c.callee.name;
    return adi === "createAnimatedComponent" && t.isIdentifier(c.arguments[0]) && rnYazisi(yol, c.arguments[0].name);
  };
  return {
    name: "kronikler-yazi-tavani",
    visitor: {
      // Program girişinde gezilir: JSX'i dönüştüren ve içe aktarmaları yeniden adlandıran eklentilerden önce çalışsın.
      Program(program, durum) {
        if (/[\\/]node_modules[\\/]/.test(durum.filename || "")) return;
        program.traverse({
          JSXOpeningElement(yol) {
            const ad = yol.node.name;
            const uygun = t.isJSXIdentifier(ad)
              ? rnYazisi(yol, ad.name) || canliYazi(yol, ad.name)
              : t.isJSXMemberExpression(ad) && t.isJSXIdentifier(ad.object) && HEDEF.has(ad.property.name) && canliNesne(yol, ad.object.name);
            if (!uygun || yol.node.attributes.some((a) => t.isJSXAttribute(a) && a.name.name === OZELLIK)) return;
            yol.node.attributes.unshift(t.jsxAttribute(t.jsxIdentifier(OZELLIK), t.jsxExpressionContainer(t.numericLiteral(TAVAN))));
          },
        });
      },
    },
  };
};
