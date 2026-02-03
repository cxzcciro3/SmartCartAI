# SmartCartAI 🛒🤖

SmartCartAI é um aplicativo de lista de compras colaborativo e inteligente, projetado para famílias que desejam simplificar a organização doméstica. Sem a necessidade de logins tradicionais, o app permite que famílias colaborem em tempo real com o auxílio de uma inteligência artificial poderosa.

## ✨ Funcionalidades

- **Acesso Sem Login:** Entre em uma família usando apenas um código de acesso único ou escaneando um QR Code.
- **Sincronização em Tempo Real:** Atualizações instantâneas entre todos os dispositivos da família através do Supabase.
- **Assistente IA (DeepSeek):** Converse com uma IA dedicada para receber sugestões de itens, ingredientes para receitas ou listas para ocasiões especiais.
- **Múltiplas Listas:** Crie sub-listas para diferentes finalidades (Churrasco, Mercado semanal, Farmácia, etc).
- **Interface Moderna:** Design limpo, intuitivo e responsivo para Android, iOS e Web.

## 🚀 Tecnologias

- **Frontend:** [React Native](https://reactnative.dev/) com [Expo](https://expo.dev/)
- **Navegação:** [Expo Router](https://docs.expo.dev/router/introduction/)
- **Estado:** [Zustand](https://github.com/pmndrs/zustand)
- **Backend:** [Supabase](https://supabase.com/) (PostgreSQL & Realtime)
- **IA:** [DeepSeek API](https://www.deepseek.com/)
- **Ícones/UI:** [Material Community Icons](https://icons.expo.fyi/)

## 🛠️ Configuração e Instalação

### 1. Pré-requisitos
- Node.js instalado
- Conta no [Supabase](https://supabase.com/)
- Chave de API do [DeepSeek](https://www.deepseek.com/)

### 2. Instalação
Clone o repositório e instale as dependências:
```bash
git clone https://github.com/seu-usuario/SmartCartAI.git
cd SmartCartAI
npm install
```

### 3. Variáveis de Ambiente
Renomeie o arquivo `.env.example` para `.env` e preencha com suas credenciais:
```env
EXPO_PUBLIC_SUPABASE_URL=sua-url-do-supabase
EXPO_PUBLIC_SUPABASE_ANON_KEY=sua-chave-anon-do-supabase
EXPO_PUBLIC_DEEPSEEK_API_KEY=sua-chave-do-deepseek
```

### 4. Banco de Dados (Supabase)
No SQL Editor do seu projeto Supabase, execute o seguinte script para criar as tabelas e políticas de segurança:

```sql
-- Criar tabela de famílias
create table public.families (
  id uuid primary key default gen_random_uuid(),
  access_key text unique not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Criar tabela de listas de compras
create table public.shopping_lists (
  id uuid primary key default gen_random_uuid(),
  family_id uuid references public.families(id) on delete cascade not null,
  name text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Criar tabela de itens das listas
create table public.list_items (
  id uuid primary key default gen_random_uuid(),
  list_id uuid references public.shopping_lists(id) on delete cascade not null,
  name text not null,
  quantity numeric,
  unit text,
  status boolean default false not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Habilitar Realtime
alter publication supabase_realtime add table families;
alter publication supabase_realtime add table shopping_lists;
alter publication supabase_realtime add table list_items;

-- Habilitar RLS e Acesso Público
alter table public.families enable row level security;
alter table public.shopping_lists enable row level security;
alter table public.list_items enable row level security;

create policy "Acesso Total" on public.families for all using (true);
create policy "Acesso Total" on public.shopping_lists for all using (true);
create policy "Acesso Total" on public.list_items for all using (true);
```

### 5. Executando o App
```bash
npm start
```

## 📱 Capturas de Tela
*(Adicione aqui links para imagens do seu app)*

## 📄 Licença
Este projeto está sob a licença MIT. Veja o arquivo [LICENSE](LICENSE) para mais detalhes.

---
Desenvolvido com ❤️ para simplificar as compras em família.
