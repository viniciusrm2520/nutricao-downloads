'use strict';

/* Downloads: aponta os botões para a versão mais nova. Se algo falhar, ficam
   os links do HTML, que levam à página de versões no GitHub. */
const API = 'https://api.github.com/repos/viniciusrm2520/nutricao-downloads/releases/latest';
const PREFIXO = 'https://github.com/viniciusrm2520/nutricao-downloads/releases/download/';
const ARQUIVOS = { android: 'nutricao.apk', windows: 'nutricao-setup.exe' };

function enderecoSeguro(texto) {
  try {
    // Normaliza antes de conferir, para "/../" não escapar do repositório.
    const url = new URL(texto).href;
    return url.startsWith(PREFIXO) ? url : null;
  } catch {
    return null;
  }
}

async function apontarDownloads() {
  const corta = new AbortController();
  const prazo = setTimeout(() => corta.abort(), 8000);
  try {
    const res = await fetch(API, { signal: corta.signal, headers: { Accept: 'application/vnd.github+json' } });
    if (!res.ok) return;
    const versao = await res.json();
    const numero = /^v?(\d+(?:\.\d+)+)/.exec(versao.tag_name)?.[1];
    for (const [so, nome] of Object.entries(ARQUIVOS)) {
      const arquivo = versao.assets?.find((a) => a.name === nome);
      const url = arquivo && enderecoSeguro(arquivo.browser_download_url);
      if (!url) continue;
      const mega = arquivo.size > 0 ? `${Math.max(1, Math.round(arquivo.size / 1e6))} MB` : '';
      const detalhe = [numero && `Versão ${numero}`, mega].filter(Boolean).join(' · ') || nome;
      for (const link of document.querySelectorAll(`.baixar[data-so="${so}"]`)) {
        link.href = url;
        link.querySelector('[data-detalhe]').textContent = detalhe;
      }
    }
  } catch {
    // Sem rede ou sem resposta: os links do HTML continuam valendo.
  } finally {
    clearTimeout(prazo);
  }
}

function sistema() {
  const ua = navigator.userAgent;
  if (/iPhone|iPod/.test(ua)) return 'iPhone';
  // O iPad se apresenta como Mac, mas tem tela de toque.
  if (/iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'iPad';
  if (/Android/.test(ua)) return 'android';
  if (/Windows NT/.test(ua)) return 'windows';
  if (/Macintosh/.test(ua)) return 'Mac';
  if (/CrOS/.test(ua)) return 'Chromebook';
  if (/Linux/.test(ua)) return 'Linux';
  return null;
}

function destacarSistema() {
  const so = sistema();
  if (!so) return;
  if (!ARQUIVOS[so]) {
    const aviso = document.getElementById('aviso-so');
    aviso.textContent = `Não há versão para ${so}. Você pode baixar o app em um celular Android ou em um computador com Windows.`;
    aviso.hidden = false;
    return;
  }
  for (const link of document.querySelectorAll(`.baixar[data-so="${so}"]`)) link.classList.add('meu');
  const cartao = document.querySelector(`[data-cartao="${so}"]`);
  cartao.classList.add('meu');
  // Muda a ordem no documento, para o teclado seguir o que se vê.
  cartao.parentElement.prepend(cartao);
  const grupo = document.querySelector('.baixar-grupo');
  grupo.prepend(grupo.querySelector(`[data-so="${so}"]`));
}

/* Amostra: monta o jantar de um dia que já tem 1.221 kcal. */
function montarPrato() {
  const META = 2000, ANTES = 1221, CABEM = 8;
  const $ = (id) => document.getElementById(id);
  const n = (v) => v.toLocaleString('pt-BR', { maximumFractionDigits: 0, useGrouping: 'always' });
  const itens = [];

  function mostrar() {
    const kcal = Math.round(itens.reduce((s, i) => s + i.kcal, 0));
    const dia = ANTES + kcal;
    const falta = META - dia;
    const bateu = dia >= META * .9 && dia <= META * 1.1;
    $('prato-quantos').textContent = itens.length === 1 ? '1 alimento no prato' : `${itens.length} alimentos no prato`;
    $('prato-kcal').textContent = `${n(kcal)} kcal`;
    $('prato-dia').textContent = `${n(dia)} de ${n(META)} kcal`;
    const cheio = ANTES / META * 100;
    $('prato-barra').setAttribute('width', Math.min(100 - cheio, kcal / META * 100));
    $('prato-broto').setAttribute('href', bateu ? '#broto-festa' : '#broto');
    $('prato-frase').textContent = !itens.length ? 'O prato está vazio.'
      : bateu ? 'Meta batida! +50 XP' : falta > 0 ? 'Boa! Continue.' : 'Passou um pouco da meta.';
    $('prato-resto').textContent = bateu ? `O dia fecha com ${n(dia)} de ${n(META)} kcal.`
      : falta > 0 ? `Faltam ${n(falta)} kcal para fechar o dia.` : `${n(-falta)} kcal acima da meta. Acontece.`;
    $('prato-tirar').disabled = $('prato-limpar').disabled = !itens.length;

    // Só acrescenta ou tira o que mudou: os outros não caem de novo.
    const prato = $('prato-itens');
    prato.querySelector('.mais')?.remove();
    while (prato.children.length > Math.min(itens.length, CABEM)) prato.lastChild.remove();
    for (const item of itens.slice(prato.children.length, CABEM)) {
      const img = new Image(58, 58);
      img.alt = '';
      img.src = `img/alimentos/${item.icone}.svg`;
      prato.append(img);
    }
    if (itens.length > CABEM) {
      const mais = document.createElement('span');
      mais.className = 'mais';
      mais.textContent = `+${itens.length - CABEM}`;
      prato.append(mais);
    }
  }

  $('bandeja').addEventListener('click', (e) => {
    const botao = e.target.closest('button');
    if (!botao) return;
    itens.push({ kcal: Number(botao.dataset.kcal), icone: botao.dataset.icone });
    mostrar();
  });
  const tirar = (quantos) => {
    itens.splice(-quantos);
    mostrar();
    // Botão desligado perde o foco: devolve à bandeja quem usa o teclado.
    if (!itens.length) $('bandeja').querySelector('button').focus({ preventScroll: true });
  };
  $('prato-tirar').addEventListener('click', () => tirar(1));
  $('prato-limpar').addEventListener('click', () => tirar(itens.length));
  $('prato').hidden = false;
  mostrar();
}

destacarSistema();
montarPrato();
apontarDownloads();
