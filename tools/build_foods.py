# /home/user/app-saude/tools/build_foods.py
# Gera assets/www/foods.js a partir do JSON da tabela TACO (NEPA/UNICAMP) já extraído.
import json, sys
d = json.load(open(sys.argv[1], encoding='utf-8'))
foods = d['foods_default']['foods']
house = {h['taco_id']: h['measures'] for h in d['household_default']['foods']}
def num(v):
    if isinstance(v, dict): return 0
    return v
out = []
for f in foods:
    n = f['nutrients']
    ms = []
    seen = set()
    for m in house.get(f['id'], []):
        lab = m['measure']
        if lab in seen or not m.get('grams'): continue
        seen.add(lab); ms.append([lab, m['grams']])
    out.append([f['id'], f['name'], f['category'], num(n['energy_kcal']), num(n['protein_g']),
                num(n['carbohydrate_g']), num(n['lipids_g']), ms])
js = ('// /home/user/app-saude/assets/www/foods.js\n'
      '// Fonte: TACO - Tabela Brasileira de Composição de Alimentos, 4ª ed. (NEPA/UNICAMP, 2011), valores por 100 g.\n'
      '// Medidas caseiras: IBGE, POF 2008-2009, mapeamento do projeto taco-br-mcp.\n'
      '// Formato: [id, nome, grupo, kcal, proteína g, carboidrato g, gordura g, [[medida, gramas], ...]]\n'
      'window.TACO = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
open(sys.argv[2], 'w', encoding='utf-8').write(js)
print(len(out), 'alimentos;', sum(1 for o in out if o[7]), 'com medidas;', sum(1 for o in out if o[3] is None), 'sem kcal')
