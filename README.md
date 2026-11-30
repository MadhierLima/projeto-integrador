# Sistema de Chamados de TI

## Sobre o projeto

O Sistema de Chamados de TI é uma aplicação web desenvolvida como Projeto Integrador do curso de Análise e Desenvolvimento de Sistemas da UNINOVE.

O objetivo é centralizar as solicitações de suporte técnico em um único ambiente, permitindo que funcionários registrem problemas, técnicos realizem os atendimentos e administradores acompanhem o funcionamento do sistema.

O projeto foi desenvolvido em equipe, com divisão de atividades entre Front-End, Back-End e Banco de Dados.

**Acesse a aplicação:**  
https://sistema-chamados-frontend-3wiu.onrender.com/

## Funcionalidades

### Funcionário
- Abertura de novos chamados.
- Seleção de categoria e prioridade.
- Acompanhamento dos chamados registrados.
- Consulta ao status e ao histórico de cada solicitação.

### Técnico
- Visualização dos chamados.
- Filtros por status.
- Atribuição de chamados ao próprio técnico.
- Atualização do andamento do atendimento.
- Registro de observações e resolução dos chamados.

### Administrador
- Painel com resumo dos chamados.
- Visualização de dados por status, categoria e prioridade.
- Cadastro, edição e gerenciamento de usuários.
- Ativação e desativação de contas.

O cadastro de usuários é realizado pelo administrador, não havendo registro público na aplicação.

## Tecnologias utilizadas

- **HTML5:** estrutura das páginas.
- **CSS3:** estilização e organização visual.
- **JavaScript:** funcionalidades e interações do Front-End.
- **Node.js:** ambiente de execução do Back-End.
- **Express:** desenvolvimento da API.
- **MySQL:** armazenamento e gerenciamento dos dados.

## Estrutura do projeto

```text
Projeto/
├── BackEnd/
│   ├── database/
│   │   └── schema.sql
│   ├── conexao.js
│   ├── criar-admin.js
│   ├── server-mysql.js
│   └── package.json
│
├── FrontEnd/
│   ├── script/
│   ├── style/
│   ├── index.html
│   ├── login.html
│   └── demais páginas HTML
│
└── README.md
```

## Status do projeto

**Concluído.**

Projeto acadêmico desenvolvido em equipe como parte do Projeto Integrador do curso de Análise e Desenvolvimento de Sistemas – UNINOVE.