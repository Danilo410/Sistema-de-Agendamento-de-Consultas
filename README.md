# Sistema de Agendamento de Consultas Médicas — Indexação com Árvore B

Projeto da Faculdade Anhanguera (Unidade Turu) — 4ª entrega. Uma rede hospitalar guarda milhões de agendamentos em disco e precisa
buscar por **CPF do paciente**, **CRM do médico** ou **data**, lendo o mínimo possível de páginas do disco.

## O que foi implementado
- **Árvore B em arquivo** (`js/btree.js`): cada nó ocupa uma página de 4096 bytes. O grau mínimo `t` é
  calculado a partir do tamanho da página (145 chaves por nó, `t = 73`, até 146 filhos), para a árvore
  ficar baixa (altura 2 com 4000 consultas).
- **Índice primário** (código da consulta) e **índices secundários** (CPF, CRM e data). Chaves repetidas
  são tratadas com chave composta (valor + código) e busca por faixa.
- **Arquivo de dados** com registros de tamanho fixo (42 por página).
- **Persistência**: os arquivos paginados ficam no IndexedDB do navegador.
- **Relatório diário** (`js/ordenacao.js`): ordenação por comparação com **Merge Sort, Quick Sort e Heap Sort**,
  mostrando o número de comparações de cada um.
- Contagem de **páginas lidas** com índice x busca sequencial, e bloqueio de horário duplicado.
- Login por perfil (administrador, atendente, médico) e assistente de ajuda.

## Como executar
Não precisa instalar nada. Abra `index.html` no navegador (ou use o link do GitHub Pages).

Usuários de demonstração: `admin / admin123`, `atendente / aten123`, `medico / medico123`.

## Estrutura
```
index.html          página principal
css/estilo.css      estilos
js/btree.js         arquivo paginado + Árvore B
js/ordenacao.js     Merge Sort, Quick Sort, Heap Sort
js/dados.js         dados fictícios, arquivo de dados, índices, IndexedDB
js/app.js           interface (buscar, agendar, relatório)
js/auth.js          login e permissões
js/assistente.js    assistente de ajuda
```

## Limitações
- Não há remoção de consultas (exclusão de chaves na Árvore B).
- Os "arquivos" ficam no armazenamento do navegador, não em uma pasta do computador.
- Todos os dados são fictícios.

## Equipe
Itallo Cardoso Freitas, Danilo da Silva Portela, Paulo Victor Fernandes Coelho Martins e Breno.
