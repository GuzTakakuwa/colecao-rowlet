# Rowlet Collection Tracker - Design Document

**Data:** 2026-03-04
**Status:** Aprovado

## Objetivo

Criar um album digital online para rastrear a colecao de cartas Pokemon TCG do Rowlet. Acessivel de qualquer dispositivo (celular ou PC), com visual de album de figurinhas onde cartas que o usuario possui ficam coloridas e as demais em escala de cinza.

## Requisitos

### Funcionais

- Exibir todas as cartas Rowlet existentes no formato de album
- Cartas que o usuario possui: exibidas coloridas com indicador visual
- Cartas que o usuario nao possui: exibidas em escala de cinza (CSS grayscale)
- 4 abas de filtragem por idioma:
  - **Todas** - todas as cartas independente do idioma
  - **PT-BR** - cartas disponiveis em portugues
  - **English** - cartas disponiveis em ingles
  - **Japanese** - cartas disponiveis em japones
- Clicar numa carta abre modal com detalhes e botao "Tenho/Remover"
- Barra de progresso por aba (cartas possuidas / total)
- Exportar colecao como arquivo JSON
- Importar colecao de arquivo JSON
- Responsivo (funciona em celular e desktop)

### Nao-Funcionais

- Dados salvos em localStorage do navegador
- Imagens das cartas puxadas automaticamente da Pokemon TCG API
- Catalogo de cartas pre-carregado como JSON estatico (nao depende da API em runtime)
- Deploy gratuito no Vercel
- PWA (instalavel no celular)

## Arquitetura

### Stack

- **Frontend:** React 18 + Vite
- **Estilo:** CSS Modules ou Tailwind CSS
- **Dados:** localStorage + Export/Import JSON
- **Imagens:** Pokemon TCG API (pokemontcg.io) - pre-buscadas no build
- **Deploy:** Vercel (gratuito)

### Componentes React

```
App
  |- TabBar (Todas / PT-BR / English / Japanese)
  |- ProgressBar (progresso por aba)
  |- CardGrid (grid responsivo de cartas)
  |    |- CardThumbnail (miniatura: colorida ou P&B)
  |- CardModal (detalhes + botao Tenho/Remover)
  |- ImportExport (botoes exportar/importar JSON)
```

### Modelo de Dados

**localStorage:**
```json
{
  "collection": [
    { "id": "sv1-18", "owned": true },
    { "id": "sm1-9", "owned": true }
  ]
}
```

**Catalogo estatico (JSON no bundle):**
```json
[
  {
    "id": "sv1-18",
    "name": "Rowlet",
    "set": "Scarlet & Violet",
    "number": "18",
    "language": "en",
    "imageUrl": "https://images.pokemontcg.io/sv1/18.png"
  }
]
```

### Fluxo Principal

1. App carrega catalogo estatico de todas as cartas Rowlet
2. App carrega colecao do localStorage
3. Renderiza grid com cartas coloridas (possuidas) ou P&B (nao possuidas)
4. Usuario clica numa carta -> modal com detalhes
5. Usuario marca "Tenho" -> salva no localStorage, carta fica colorida
6. Usuario pode exportar JSON e importar em outro dispositivo

### API Externa

- **Pokemon TCG API** (https://pokemontcg.io/)
  - Usada apenas no setup/build para gerar o catalogo estatico
  - Endpoint: `GET /v2/cards?q=name:rowlet`
  - Retorna dados + URLs de imagens de todas as cartas Rowlet
  - Gratuita, sem necessidade de API key para uso basico

## Decisoes de Design

1. **Catalogo estatico vs busca em tempo real:** Catalogo pre-gerado evita dependencia da API em runtime e garante carregamento rapido
2. **localStorage vs banco na nuvem:** Simplicidade e zero custo. Export/Import JSON resolve sincronizacao entre dispositivos
3. **Grayscale via CSS:** `filter: grayscale(100%)` e simples, performatico e reversivel
4. **PWA:** Permite "instalar" no celular como app nativo, funciona offline com o catalogo estatico
