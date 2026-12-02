# diceware-ptbr

Gerador de frases-senha com palavras em português, no estilo da [lista longa da EFF](https://www.eff.org/dice).

**Site:** https://fernandollisboa.github.io/diceware-ptbr/

```
bacano-forrar-singelo-nadadeira-cabresto-marinar
```

## Por que funciona

A lista tem 7776 palavras (6⁵, uma para cada resultado de cinco dados). Cada palavra sorteada vale log₂(7776) ≈ 12,9 bits:

| Palavras | Bits | Uso |
|---|---|---|
| 4 | 51,7 | contas comuns |
| 5 | 64,6 | bom |
| 6 | 77,5 | senha mestra (gerenciador de senhas, disco criptografado) |
| 7 | 90,5 | paranoia saudável |

O cálculo já assume que o atacante conhece a lista inteira. A segurança vem do sorteio ser aleatório, não do segredo da lista. Por isso não troque palavras depois de sortear.

## Site

Página estática, sem dependências e sem build. O sorteio usa `crypto.getRandomValues` com amostragem por rejeição. Não tem analytics nem cookies, e a CSP da página (`connect-src 'self'`) impede que qualquer coisa seja enviada para fora.

Também dá para digitar os números de dados físicos e ver as palavras correspondentes.

Rodar localmente:

```sh
python3 -m http.server   # e abra http://localhost:8000
```

## Terminal

```sh
./senha            # 6 palavras separadas por hífen
./senha -n 7 -s ' '
```

Ou direto, só com coreutils:

```sh
cut -f2 diceware-ptbr.txt | shuf -r -n 6 --random-source=/dev/urandom | paste -sd-
```

## A lista

`diceware-ptbr.txt` tem uma palavra por linha, no formato `11111<TAB>abacate`.

- 4 a 9 letras, só `a-z` (sem acento, cedilha ou hífen), para digitar em qualquer teclado.
- Palavras comuns: ordem de frequência das legendas do OpenSubtitles 2018 ([hermitdave/FrequencyWords](https://github.com/hermitdave/FrequencyWords)).
- Palavras reais: conferidas no dicionário do corretor do LibreOffice ([pythonprobr/palavras](https://github.com/pythonprobr/palavras)).
- Sem plurais quando o singular está na lista, e só uma forma de cada par de gênero (gato/gata).
- Sem palavrões, ofensas e termos sensíveis ([`build/denylist.txt`](build/denylist.txt)).

Para gerar de novo:

```sh
curl -sSLO https://raw.githubusercontent.com/hermitdave/FrequencyWords/master/content/2018/pt_br/pt_br_full.txt
curl -sSLO https://raw.githubusercontent.com/pythonprobr/palavras/master/palavras.txt
python3 build/make.py pt_br_full.txt palavras.txt build/denylist.txt diceware-ptbr.txt
```

## Licença

Código sob MIT. A lista é derivada do conteúdo do FrequencyWords (CC BY-SA 4.0) e é distribuída sob [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
