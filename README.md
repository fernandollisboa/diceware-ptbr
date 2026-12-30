# anota a senha

Gerador de frases-senha com palavras em português, no estilo da [lista longa da EFF](https://www.eff.org/dice).

**Site:** https://senhas.tolisa.com.br/

```
acerola-forrar-singelo-nadadeira-cabresto-marinar
```

(Esta é só um exemplo: não use, porque ela é pública.)

## Como lembrar

Junte as palavras numa cena só, bem absurda:

![Uma acerola de nadadeiras forra a mesa com um pano simples e segura pelo cabresto um peixe que está marinando numa tigela](acerola.svg)

> A **acerola** foi **forrar** a mesa com um pano **singelo**, calçou a **nadadeira**, botou o **cabresto** no peixe e deixou ele **marinar**.

- Quanto mais ridícula a cena, melhor ela gruda. A que você inventa funciona mais que a dos outros.
- Mantenha a ordem e as palavras exatas: é "forrar", não "forrou".
- Anote num lugar seguro até decorar, e repita de cabeça nos primeiros dias.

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

Página estática, sem dependências e sem build.

- Sorteio com `crypto.getRandomValues` e amostragem por rejeição (sem viés entre as palavras).
- De 3 a 12 palavras, separadas por hífen, ponto, vírgula ou sublinhado.
- Opções de maiúsculas, número e símbolo para sites que exigem. O número e o símbolo grudam no fim de uma palavra sorteada e entram na conta de bits.
- Joga cinco dados por palavra (as caras são o código dela na lista) e converte números de dados físicos em palavras.
- Visual da família do [tô lisa](https://tolisa.com.br/): mesa de madeira, fontes [VT323](fonts/VT323-OFL.txt) e [Zilla Slab](fonts/ZillaSlab-OFL.txt), e fitinhas de rotuladora. Cada jogada sorteia um de cinco copos. Os copos lado a lado estão em [`prototipo/copos.html`](prototipo/copos.html).
- A imagem do link compartilhado é o `og.jpg`, um print de [`build/og.html`](build/og.html) em 1200x630.
- O CI roda o Lighthouse em cada PR e falha se o desempenho ficar em 90 ou menos.
- Explica o método e responde as dúvidas comuns, com as fontes (inspirado no [diceware.dmuth.org](https://diceware.dmuth.org/)).
- Sem analytics nem cookies. A CSP da página (`connect-src 'self'`) impede que qualquer coisa seja enviada para fora.

Rodar localmente:

```sh
python3 -m http.server   # e abra http://localhost:8000
```

## Terminal

```sh
./senha            # 6 palavras separadas por hífen
./senha -n 7 -s .
```

Ou direto, só com coreutils:

```sh
cut -f2 diceware-ptbr.txt | shuf -r -n 6 --random-source=/dev/urandom | paste -sd-
```

## A lista

`diceware-ptbr.txt` tem uma palavra por linha, no formato `11111<TAB>abacate`.

- 4 a 10 letras, só `a-z` (sem acento, cedilha ou hífen), para digitar em qualquer teclado.
- Palavras comuns: ordem de frequência das legendas do OpenSubtitles 2018 ([hermitdave/FrequencyWords](https://github.com/hermitdave/FrequencyWords)).
- Palavras reais: conferidas no dicionário do corretor do LibreOffice ([pythonprobr/palavras](https://github.com/pythonprobr/palavras)).
- Sem plurais quando o singular está na lista, e só uma forma de cada par de gênero (gato/gata).
- Sem ofensa a grupos de pessoas, termos sensíveis nem palavrão pesado; 13 xingamentos leves entraram de propósito ([`build/denylist.txt`](build/denylist.txt)).
- Revisada palavra por palavra: saíram grafias de Portugal, estrangeirismos, quase todos os nomes próprios e palavras que só existem com acento; entraram acerola, comida e cultura do Brasil, estados e capitais, vizinhos da América do Sul, times de futebol, tarô, astrologia e uns xingamentos leves ([`build/revisao.txt`](build/revisao.txt)).

Para gerar de novo:

```sh
curl -sSLO https://raw.githubusercontent.com/hermitdave/FrequencyWords/master/content/2018/pt_br/pt_br_full.txt
curl -sSLO https://raw.githubusercontent.com/pythonprobr/palavras/master/palavras.txt
python3 build/make.py pt_br_full.txt palavras.txt build/denylist.txt build/revisao.txt diceware-ptbr.txt
```

## Fontes

- Arnold Reinhold, [The Diceware Passphrase Home Page](https://theworld.com/~reinhold/diceware.html) e [Diceware FAQ](https://theworld.com/~reinhold/dicewarefaq.html)
- EFF, [Dice-Generated Passphrases](https://www.eff.org/dice) e [New Wordlists for Random Passphrases](https://www.eff.org/deeplinks/2016/07/new-wordlists-random-passphrases)
- NIST, [SP 800-63B-4](https://pages.nist.gov/800-63-4/sp800-63b.html), seção 3.1.1 (sem regras de composição, aceitar pelo menos 64 caracteres)
- MDN, [Crypto.getRandomValues()](https://developer.mozilla.org/en-US/docs/Web/API/Crypto/getRandomValues)
- xkcd 936, [Password Strength](https://xkcd.com/936/)
- Douglas Muth, [diceware.dmuth.org](https://diceware.dmuth.org/) (inspiração)

Diceware é marca registrada de A. G. Reinhold.

## Licença

Código sob MIT. A lista é derivada do conteúdo do FrequencyWords (CC BY-SA 4.0) e é distribuída sob [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
