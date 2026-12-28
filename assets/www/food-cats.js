// /home/user/app-saude/assets/www/food-cats.js
// Categorias e ícones dos alimentos.
// foodCat(nome, grupo) devolve a chave da categoria; foodIcon(nome, categoria) devolve 1 ou 2 emojis.
(function () {
  const nz = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[,()/]/g, ' ').replace(/\s+/g, ' ').trim();

  // chave, nome, ícone, cor do fundo do ícone
  const CATS = [
    ['frutas', 'Frutas', '🍎', '#FFE1DC'],
    ['sucos', 'Sucos', '🧃', '#FFEBD2'],
    ['verduras', 'Verduras e legumes', '🥦', '#E1F3E3'],
    ['raizes', 'Batatas e raízes', '🥔', '#F4E8D8'],
    ['graos', 'Arroz, cereais e farinhas', '🍚', '#F5EEDC'],
    ['feijoes', 'Feijões e grãos', '🫘', '#F1E2D8'],
    ['paes', 'Pães, bolos e biscoitos', '🍞', '#FBE9D4'],
    ['massas', 'Massas', '🍝', '#FFF1CF'],
    ['carnes', 'Carnes', '🥩', '#FBDCDC'],
    ['aves', 'Frango e aves', '🍗', '#FCE6D6'],
    ['peixes', 'Peixes e frutos do mar', '🐟', '#DDEFF7'],
    ['ovos', 'Ovos', '🥚', '#FFF3D6'],
    ['leite', 'Leite, queijo e iogurte', '🧀', '#FFF6DA'],
    ['fastfood', 'Fast food e salgados', '🍔', '#FFE3D3'],
    ['pratos', 'Pratos prontos', '🍛', '#FCE9D8'],
    ['doces', 'Doces e sobremesas', '🍫', '#F8E0EA'],
    ['bebidas', 'Bebidas', '☕', '#E6EEF8'],
    ['castanhas', 'Castanhas e sementes', '🥜', '#F3E6D6'],
    ['suplementos', 'Suplementos', '💪', '#E8E4F8'],
    ['gorduras', 'Óleos, manteiga e molhos', '🧈', '#FFF4D2'],
    ['outros', 'Temperos e outros', '🧂', '#EEEDEC']
  ];

  // regras por nome, na ordem: a primeira que bater define a categoria
  const BY_NAME = [
    ['suplementos', /whey|hipercalor|albumina|isotonic|creatina/],
    ['outros', /leite de coco/],
    ['frutas', /^acai(?! na tigela)|^caqui|^fruta-pao/],
    ['doces', /leite condensado|acai na tigela|^chantilly/],
    ['sucos', /\bsuco\b|refresco|\bcana caldo|caldo de cana|polpa congelada|vitamina de fruta/],
    ['fastfood', /pizza|x-burguer|x burguer|sanduiche|hamburguer de lanchonete|cachorro-quente|cachorro quente|misto quente|esfiha|coxinha|^pastel|croquete|empada|tipo chips|batata inglesa frita|^batata frita|^pipoca|nuggets|salgadinho|^quibe frito|frango a passarinho/],
    ['massas', /miojo|lamen|macarrao|lasanha|nhoque|yakisoba|espaguete|talharim|ravioli/],
    ['graos', /^farinha|^amido|^milho amido|^fuba|^milho fuba|^polvilho|^fecula|^creme de arroz|^creme de milho|^mingau|^cereais|^cereal|^cuscuz|^granola|^aveia|^arroz(?! carreteiro)|^canjica|^curau|^polenta|^quinoa|^chia/],
    ['paes', /\bpao\b|biscoito|bolacha|^bolo|^torrada|bisnaguinha|croissant|^sonho|tapioca|crepioca|^pamonha|^bolinho/],
    ['ovos', /^ovo|omelete/],
    ['leite', /^leite|iogurte|^queijo|requeijao|cream cheese|cottage|creme de leite|bebida lactea|petit suisse/],
    ['doces', /chocolate|brigadeiro|beijinho|pudim|^doce|doce em|doce cremoso|goiabada|geleia|sorvete|picole|cocada|pe-de-moleque|pacoca|quindim|marmelada|rapadura|achocolatado|^acucar|^mel\b|^melado|maria mole|barra de cereal|gelatina|em calda|cascao|^glicose/],
    ['verduras', /^salada|^seleta|^tomate (extrato|molho|pure|salada)/],
    ['pratos', /^sopa|^panqueca|^arroz carreteiro|estrogonofe|feijoada|^lasanha/],
    ['aves', /^frango|^peru\b|peito de peru|linguica frango|^chester/],
    ['peixes', /tilapia|salmao|atum|sardinha|camarao|^peixe|bacalhau/],
    ['carnes', /^carne|bacon|salsicha|linguica|presunto|apresuntado|mortadela|salame|toucinho|^porco|hamburguer bovino|almondega|^quibe\b|^bife|charque/],
    ['castanhas', /amendoim|^castanha|^amendoa|^noz\b|^nozes|linhaca|gergelim|^pinhao/],
    ['frutas', /^coco cru|^coco verde|^pupunha|^acai/],
    ['raizes', /^batata|mandioca|aipim|macaxeira|inhame|^cara\b|mandioquinha/],
    ['bebidas', /coca-cola|coca cola|guarana|pepsi|fanta|sprite|^cafe|^capuccino|^cappuccino|^cha\b|refrigerante|cerveja|vinho|^agua|agua de|aguardente/],
    ['gorduras', /^manteiga|^margarina|^oleo|^azeite|maionese|^molho/],
    ['outros', /^caldo de|^sal\b|shoyu|fermento|tempero|azeitona|leite de coco/]
  ];
  // grupos da TACO (e dos extras) para o que sobrar
  const BY_GROUP = [
    [/fruta/, 'frutas'], [/verdura|hortali/, 'verduras'], [/cereai/, 'graos'], [/leguminosa/, 'feijoes'],
    [/pao|paes/, 'paes'], [/carne/, 'carnes'], [/pescado|peixe/, 'peixes'], [/leite/, 'leite'], [/ovo/, 'ovos'],
    [/acucarado|doce/, 'doces'], [/bebida/, 'bebidas'], [/nozes|semente/, 'castanhas'], [/gordura|oleo/, 'gorduras'],
    [/preparado|prato/, 'pratos'], [/suplemento/, 'suplementos']
  ];
  function foodCat(name, group) {
    const n = nz(name), g = nz(group);
    for (const [k, re] of BY_NAME) if (re.test(n)) return k;
    for (const [re, k] of BY_GROUP) if (re.test(g)) return k;
    return 'outros';
  }

  // ---------- ícones ----------
  const FRUITS = [
    [/manga/, '🥭'], [/banana/, '🍌'], [/laranja|tangerina|mexerica|ponca|bergamota/, '🍊'], [/limao|lima/, '🍋'], [/\bmaca\b/, '🍎'],
    [/uva/, '🍇'], [/morango/, '🍓'], [/abacaxi/, '🍍'], [/melancia/, '🍉'], [/melao/, '🍈'], [/\bpera\b/, '🍐'], [/pessego|nectarina/, '🍑'],
    [/cereja|acerola|pitanga/, '🍒'], [/kiwi/, '🥝'], [/coco/, '🥥'], [/abacate/, '🥑'], [/tomate/, '🍅'], [/acai|jabuticaba|mirtilo|jamelao/, '🫐'],
    [/ameixa|caqui|figo/, '🍑'], [/fruta-pao|jaca/, '🍈'], [/goiaba/, '🍐'], [/mamao/, '🍈'], [/roma\b/, '🍎'], [/maracuja|caja|caju|graviola|cupuacu|umbu/, '🍋']
  ];
  const fruitOf = (n) => { for (const [re, e] of FRUITS) if (re.test(n)) return e; return ''; };
  const ICONS = {
    verduras: [[/alface|rucula|agriao|acelga|couve manteiga|espinafre|almeirao|chicoria|repolho|mostarda|catalonha|taioba|serralha|caruru|salsa|coentro|cebolinha|manjericao|alfavaca|aipo/, '🥬'],
      [/brocolis|couve-flor|couve flor/, '🥦'], [/cenoura/, '🥕'], [/tomate/, '🍅'], [/pepino|abobrinha|maxixe|chuchu|jilo|quiabo|vagem|jurubeba/, '🥒'], [/berinjela/, '🍆'],
      [/pimentao/, '🫑'], [/milho/, '🌽'], [/cebola|alho-poro|alho poro/, '🧅'], [/alho/, '🧄'], [/abobora/, '🎃'], [/cogumelo/, '🍄'], [/azeitona/, '🫒'], [/feijao broto/, '🌱']],
    raizes: [[/frita|chips/, '🍟'], [/batata doce/, '🍠'], [/farofa/, '🥣'], [/mandioca|aipim|macaxeira/, '🍠']],
    graos: [[/arroz/, '🍚'], [/aveia|granola|cereal|cereais|mingau|canjica|curau|creme de|farinha lactea/, '🥣'], [/milho|fuba|polenta|cuscuz|pamonha/, '🌽'], [/chia/, '🌱'], [/farinha|amido|fecula|polvilho/, '🌾']],
    paes: [[/pao de queijo/, '🧀'], [/frances|bisnaguinha|baguete/, '🥖'], [/biscoito|bolacha|wafer|cookie/, '🍪'], [/bolo/, '🍰'], [/croissant/, '🥐'], [/sonho/, '🍩'], [/tapioca|crepioca/, '🫓'], [/pamonha/, '🌽']],
    massas: [[/instantaneo|yakisoba|lamen|miojo/, '🍜']],
    feijoes: [[/extrato soluvel|leite de soja/, '🥛']],
    fastfood: [[/pizza/, '🍕'], [/pastel|coxinha|croquete|empada|salgado/, '🥟'], [/hamburguer|burguer/, '🍔'], [/cachorro/, '🌭'], [/misto|sanduiche/, '🥪'], [/esfiha/, '🫓'], [/batata|chips/, '🍟'], [/pipoca/, '🍿'], [/quibe/, '🧆'], [/passarinho|nuggets/, '🍗']],
    carnes: [[/bacon|toucinho/, '🥓'], [/salsicha|linguica/, '🌭'], [/presunto|apresuntado|mortadela|salame/, '🥓'], [/costela|pernil|bisteca/, '🍖'], [/almondega|quibe/, '🧆'], [/hamburguer/, '🍔']],
    aves: [[/peito de peru/, '🥓'], [/linguica/, '🌭']],
    peixes: [[/camarao/, '🦐'], [/caranguejo|siri/, '🦀'], [/salmao/, '🍣']],
    ovos: [[/omelete|frito|mexido/, '🍳']],
    leite: [[/queijo|requeijao|ricota|cottage|cream cheese/, '🧀'], [/achocolatado/, '🥛🍫']],
    doces: [[/sorvete|picole|chantilly/, '🍨'], [/chocolate|achocolatado|barra de cereal/, '🍫'], [/pudim|quindim|gelatina/, '🍮'], [/acai/, '🍧'], [/bolo/, '🍰'], [/pacoca|pe-de-moleque/, '🥜'],
      [/cocada/, '🥥'], [/doce de leite|leite condensado|^mel|melado/, '🍯'], [/brigadeiro|beijinho|maria mole|acucar|rapadura|glicose/, '🍬']],
    bebidas: [[/cafe|capuccino|cappuccino/, '☕'], [/cha\b/, '🍵'], [/cerveja/, '🍺'], [/vinho/, '🍷'], [/aguardente|cachaca/, '🥃'], [/coco/, '🥥'], [/^agua$/, '💧'], [/agua tonica|refrigerante|isotonic/, '🥤']],
    castanhas: [[/amendoim/, '🥜'], [/linhaca|gergelim|chia/, '🌱']],
    suplementos: [[/isotonic/, '🥤']],
    gorduras: [[/manteiga|margarina/, '🧈'], [/azeite/, '🫒'], [/girassol/, '🌻'], [/milho/, '🌽'], [/maionese/, '🥚'], [/tomate|molho/, '🍅']],
    pratos: [[/sopa/, '🥣'], [/salada|salpicao|tabule/, '🥗'], [/panqueca/, '🥞'], [/acaraje/, '🧆'], [/feijoada|feijao|baiao|tutu|dobradinha|vaca atolada|sarapatel/, '🍲'], [/bife a cavalo/, '🍳']],
    outros: [[/sal\b|tempero/, '🧂'], [/shoyu/, '🥢'], [/fermento/, '🧁'], [/caldo/, '🍲'], [/coco/, '🥥'], [/azeitona/, '🫒']]
  };
  const BASE = { frutas: '🍏', verduras: '🥗', raizes: '🥔', graos: '🌾', feijoes: '🫘', paes: '🍞', massas: '🍝', carnes: '🥩', aves: '🍗', peixes: '🐟', ovos: '🥚', leite: '🥛', fastfood: '🍔', pratos: '🍛', doces: '🍬', bebidas: '🥤', castanhas: '🌰', suplementos: '💪', gorduras: '🫒', outros: '🍽️', sucos: '🧃' };
  function foodIcon(name, cat) {
    const n = nz(name);
    if (cat === 'sucos') { const f = fruitOf(n); return f ? '🥤' + f : '🧃'; }
    if (cat === 'frutas') return fruitOf(n) || BASE.frutas;
    if (cat === 'doces' && /doce|geleia|em calda|cascao|marmelada|goiabada/.test(n) && !/doce de leite/.test(n)) { const f = fruitOf(n) || (/marmelada/.test(n) ? '🍐' : /abobora/.test(n) ? '🎃' : ''); if (f) return '🍯' + f; }
    if (cat === 'leite' && /iogurte|petit|bebida lactea/.test(n)) { const f = fruitOf(n); return f ? '🥛' + f : '🥛'; }
    for (const [re, e] of ICONS[cat] || []) if (re.test(n)) return e;
    return BASE[cat] || '🍽️';
  }
  // alimentos in natura (crus, sem preparo) para aparecerem primeiro
  function isNatural(name, cat) {
    const n = nz(name);
    if (cat !== 'frutas' && cat !== 'verduras') return false;
    return !/suco|polpa|doce|calda|enlatad|conserva|frit|desidrat|congelad|\bpo\b|mistura|industrializ|extrato|molho|pure|refogad/.test(n);
  }
  window.FOOD_CATS = CATS;
  window.foodCat = foodCat;
  window.foodIcon = foodIcon;
  window.foodIsNatural = isNatural;
})();
