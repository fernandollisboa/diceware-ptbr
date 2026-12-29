#!/usr/bin/env python3
"""Gera a lista diceware-ptbr (7776 palavras) a partir de duas fontes publicas.

Uso:
  python3 build/make.py FREQ.txt PALAVRAS.txt DENYLIST.txt REVISAO.txt SAIDA.txt

Fontes:
  FREQ.txt      hermitdave/FrequencyWords content/2018/pt_br/pt_br_full.txt
                (frequencia de palavras nas legendas do OpenSubtitles 2018)
  PALAVRAS.txt  pythonprobr/palavras palavras.txt
                (dicionario do corretor do LibreOffice; confirma que a palavra existe)

Regras:
  1. Somente a-z (sem acento, cedilha ou hifen), 4 a 9 letras (ate 10 nas garantidas com +).
  2. A palavra precisa existir no dicionario.
  3. Remove palavras da denylist e seus plurais/variacoes de genero.
  4. Remove plurais quando o singular ja esta na lista (casas, nuvens, oficiais...).
  5. Remove o par de genero (gato/gata): fica o mais frequente.
  6. Remove as palavras da REVISAO (lida por gente e robo) e garante as marcadas com +,
     mesmo que estejam na denylist ou sejam raras.
  7. Pega as 7776 mais frequentes, ordena alfabeticamente e numera 11111..66666.
"""
import itertools
import re
import sys

N = 7776

def variants(w):
    """Formas basicas que uma palavra pode estar flexionando."""
    out = {w}
    if w.endswith('s'):
        out.add(w[:-1])
    if w.endswith('es'):
        out.add(w[:-2])
    if w.endswith('ns'):
        out.add(w[:-2] + 'm')
    if w.endswith('ais'):
        out.add(w[:-3] + 'al')
    if w.endswith('eis'):
        out.add(w[:-3] + 'el')
    for v in list(out):
        if v and v[-1] in 'ao':
            out.add(v[:-1] + ('o' if v[-1] == 'a' else 'a'))
    return out

def main(freq_path, dict_path, deny_path, review_path, out_path):
    dic = set(w.strip() for w in open(dict_path, encoding='utf-8'))
    deny = set()
    for line in open(deny_path, encoding='utf-8'):
        line = line.split('#', 1)[0]
        deny.update(line.split())
    drop, force = set(), []
    for line in open(review_path, encoding='utf-8'):
        for w in line.split('#', 1)[0].split():
            if w.startswith('+'):
                force.append(w[1:])
            else:
                drop.add(w)
    ok = re.compile(r'^[a-z]{4,9}$')

    words, seen = [], set()
    for line in open(freq_path, encoding='utf-8'):
        w = line.split()[0].lower()
        if w in seen or not ok.match(w) or w not in dic or w in drop:
            continue
        if variants(w) & deny:
            continue
        seen.add(w)
        words.append(w)

    S = set(words)

    def is_plural(w):
        if not w.endswith('s'):
            return False
        singular = {w[:-1]}                                  # casa(s)
        if w.endswith('es'):  singular.add(w[:-2])           # flor(es), luz(es)
        if w.endswith('ns'):  singular.add(w[:-2] + 'm')     # nuvem/nuvens
        if w.endswith('ais'): singular.add(w[:-3] + 'al')    # oficial/oficiais
        if w.endswith('eis'): singular.add(w[:-3] + 'el')    # papel/papeis
        if w.endswith('is'):  singular.add(w[:-2] + 'il')    # funil/funis
        return bool(singular & S)

    plurals = {w for w in words if is_plural(w)}
    kept, base = [], set()
    for w in words:
        if w in plurals:
            continue
        if w[-1] in 'ao':
            key = w[:-1]
            if key in base:
                continue
            base.add(key)
        kept.append(w)

    print(f'candidatas {len(words)}, depois de deduplicar {len(kept)}', file=sys.stderr)
    if len(kept) < N:
        sys.exit('palavras insuficientes')
    bad = [w for w in force if not re.fullmatch('[a-z]{4,10}', w) or w in drop or force.count(w) > 1]
    if bad:
        sys.exit(f'nao da para incluir: {bad}')
    kept = force + [w for w in kept if w not in force]
    sel = sorted(kept[:N])
    if len(set(sel)) != N:
        sys.exit('palavra repetida na lista')
    codes = (''.join(p) for p in itertools.product('123456', repeat=5))
    with open(out_path, 'w', encoding='utf-8') as f:
        for c, w in zip(codes, sel):
            f.write(f'{c}\t{w}\n')

if __name__ == '__main__':
    if len(sys.argv) != 6:
        sys.exit(__doc__)
    main(*sys.argv[1:])
