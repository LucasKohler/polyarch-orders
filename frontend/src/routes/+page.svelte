<script lang="ts">
  import { createOrder, getOrder, getStock, getNotifications, getHealth, listOrders } from '$lib/api';
  import { onMount } from 'svelte';

  let userId = 'u-demo-123';
  let currentOrder: any = null;
  let pollingInterval: any = null;
  let stock: any = null;
  let notifications: any[] = [];
  let loading = false;
  let demoRunning = false;

  const sampleItems = [
    { productId: 'prod-789', quantity: 2 },
    { productId: 'prod-101', quantity: 1 }
  ];

  async function doCreateOrder() {
    loading = true;
    try {
      const res = await createOrder(userId, sampleItems);
      currentOrder = { ...res, status: res.status || 'created' };
      startPollingOrder();
      await refreshNotifications();
      await loadOrdersList();
    } catch (e: any) {
      alert('Error creating order: ' + (e.message || e));
    }
    loading = false;
  }

  async function startPollingOrder() {
    if (pollingInterval) clearInterval(pollingInterval);
    
    pollingInterval = setInterval(async () => {
      if (!currentOrder?.order_id && !currentOrder?.orderId) return;
      
      const orderId = currentOrder.order_id || currentOrder.orderId;
      const updated = await getOrder(orderId);
      if (updated) {
        currentOrder = updated;
        
        // Stop polling once confirmed or cancelled
        if (updated.status === 'confirmed' || updated.status === 'cancelled') {
          clearInterval(pollingInterval);
          await refreshNotifications();
        }
      }
    }, 1500);
  }

  async function refreshNotifications() {
    try {
      const data = await getNotifications(15);
      notifications = data.notifications || [];
    } catch (e) {
      console.warn('Could not fetch notifications');
    }
  }

  async function loadStock() {
    try {
      stock = await getStock('prod-789');
    } catch (e) {
      stock = { error: 'Catalog not reachable. Start services with docker compose.' };
    }
  }

  async function runFullDemo() {
    demoRunning = true;
    currentOrder = null;
    notifications = [];
    
    await doCreateOrder();
    
    // Give the saga some time
    setTimeout(async () => {
      await refreshNotifications();
      demoRunning = false;
    }, 4000);
  }

  async function checkHealths() {
    try {
      const h = await getHealth('order');
      console.log('Order health:', h);
    } catch {}
  }

  let ordersList: any[] = [];

  async function loadOrdersList() {
    try {
      ordersList = await listOrders(5);
    } catch (e) {
      console.warn('Could not load orders list');
      ordersList = [];
    }
  }

  // Auto refresh orders list
  const listInterval = setInterval(loadOrdersList, 5000);

  onMount(() => {
    loadStock();
    checkHealths();
    refreshNotifications();
    loadOrdersList();
    
    // Auto refresh notifications every 4s
    const notifInterval = setInterval(refreshNotifications, 4000);
    
    return () => {
      clearInterval(notifInterval);
      if (pollingInterval) clearInterval(pollingInterval);
      clearInterval(listInterval);
    };
  });
</script>

<main>
  <h1>PolyArch Orders — Laboratório de Arquitetura</h1>
  <p class="subtitle">Microsserviços poliglotas + Event-Driven + Saga + Outbox</p>

  <div class="demo-section">
    <button 
      on:click={runFullDemo} 
      disabled={loading || demoRunning}
      class="demo-btn"
    >
      {demoRunning ? 'Executando Saga...' : '🚀 Disparar Fluxo Demo Completo'}
    </button>
    <small>Cria um pedido e acompanha a Saga em tempo real (Order → Catalog → Order → Notification)</small>
  </div>

  <div class="test-section">
    <h3>Disparo Manual / Testes</h3>
    <button on:click={loadOrdersList}>Carregar Lista de Pedidos</button>
    <button on:click={() => { loadStock(); refreshNotifications(); loadOrdersList(); }}>Refresh Tudo</button>
    <small>Botões para testar manualmente o fluxo e endpoints (conforme spec inicial).</small>
  </div>

  <div class="grid">
    <!-- Criar Pedido + Status -->
    <section class="card">
      <h2>1. Criar Pedido + Status da Saga</h2>
      
      <div class="controls">
        <input bind:value={userId} placeholder="User ID" />
        <button on:click={doCreateOrder} disabled={loading}>Criar Pedido Manual</button>
      </div>

      {#if currentOrder}
        <div class="order-status">
          <h3>Pedido: {currentOrder.order_id || currentOrder.orderId}</h3>
          <div class="status-badge" class:confirmed={currentOrder.status === 'confirmed'} class:cancelled={currentOrder.status === 'cancelled'}>
            Status: <strong>{currentOrder.status}</strong>
          </div>
          
          <div class="progress">
            <div>created →</div>
            <div class:active={currentOrder.status !== 'created'}>inventory_reserved →</div>
            <div class:active={currentOrder.status === 'confirmed' || currentOrder.status === 'cancelled'}>
              {currentOrder.status === 'cancelled' ? 'cancelled' : 'confirmed'}
            </div>
          </div>
        </div>
      {:else}
        <p class="hint">Nenhum pedido ativo. Use o botão de demo acima.</p>
      {/if}
    </section>

    <!-- Visualizar Estoque -->
    <section class="card">
      <h2>2. Visualizar Estoque (Catalog Service)</h2>
      <button on:click={loadStock}>Atualizar Estoque (prod-789)</button>
      
      {#if stock}
        <pre>{JSON.stringify(stock, null, 2)}</pre>
      {/if}
    </section>

    <!-- Listar Pedidos -->
    <section class="card">
      <h2>Listar Pedidos e Status</h2>
      <button on:click={loadOrdersList}>Carregar Pedidos Recentes</button>
      {#if ordersList.length > 0}
        <ul class="orders-list">
          {#each ordersList as o}
            <li 
              class:current={currentOrder && (currentOrder.order_id === o.order_id || currentOrder.orderId === o.order_id)}
              on:click={() => { currentOrder = o; }}
              style="cursor: pointer;"
            >
              <strong>{o.order_id}</strong> — {o.status} (user: {o.user_id})
              <small>created: {o.created_at}</small>
            </li>
          {/each}
        </ul>
      {:else}
        <p class="hint">Nenhum pedido. Crie um usando o demo ou manual.</p>
      {/if}
      <small>Atualiza automaticamente. Clique em um para focar (não implementado ainda).</small>
    </section>

    <!-- Log de Notificações (real) -->
    <section class="card wide">
      <h2>3. Log de Notificações (Notification Service)</h2>
      <button on:click={refreshNotifications}>Atualizar Log</button>
      
      {#if notifications.length > 0}
        <div class="notif-list">
          {#each notifications as n}
            <div class="notif-item">
              <strong>{n.type}</strong> 
              <span class="source">({n.source})</span>
              <div class="data">{JSON.stringify(n.data)}</div>
              <small>{n.received}</small>
            </div>
          {/each}
        </div>
      {:else}
        <p class="hint">Nenhuma notificação ainda. Dispare o fluxo demo.</p>
      {/if}
    </section>
  </div>

  <footer>
    <p>
      <strong>Dica:</strong> Abra o <a href="http://localhost:8080" target="_blank">Kafka UI</a> para ver os eventos em tempo real.
      Rode <code>docker compose up --build</code> para o ambiente completo.
    </p>
  </footer>
</main>

<style>
  main { 
    font-family: system-ui, sans-serif; 
    padding: 2rem; 
    max-width: 1100px; 
    margin: auto; 
  }
  .subtitle { color: #666; margin-bottom: 1.5rem; }
  
  .demo-section {
    background: #f0f4ff;
    padding: 1rem 1.5rem;
    border-radius: 8px;
    margin-bottom: 2rem;
    text-align: center;
  }
  
  .demo-btn {
    background: #2563eb;
    color: white;
    border: none;
    padding: 0.75rem 1.5rem;
    font-size: 1.1rem;
    border-radius: 6px;
    cursor: pointer;
  }
  .demo-btn:disabled { background: #94a3b8; }
  
  .grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 1.5rem;
  }
  .wide { grid-column: 1 / -1; }
  
  .card {
    border: 1px solid #e2e8f0;
    border-radius: 10px;
    padding: 1.25rem;
  }
  
  .controls {
    display: flex;
    gap: 0.5rem;
    margin-bottom: 1rem;
  }
  
  .order-status {
    background: #f8fafc;
    padding: 1rem;
    border-radius: 6px;
  }
  
  .status-badge {
    display: inline-block;
    padding: 0.25rem 0.75rem;
    background: #e2e8f0;
    border-radius: 9999px;
    margin: 0.5rem 0;
  }
  .status-badge.confirmed { background: #dcfce7; color: #166534; }
  .status-badge.cancelled { background: #fee2e2; color: #991b1b; }
  
  .progress {
    display: flex;
    gap: 0.5rem;
    font-size: 0.9rem;
    margin-top: 0.5rem;
  }
  .progress > div {
    padding: 2px 6px;
    background: #e2e8f0;
    border-radius: 4px;
  }
  .progress > div.active {
    background: #bfdbfe;
  }
  
  .notif-list {
    max-height: 280px;
    overflow-y: auto;
    font-size: 0.9rem;
  }
  .notif-item {
    border-bottom: 1px solid #eee;
    padding: 6px 0;
  }
  .notif-item .source { color: #64748b; font-size: 0.8rem; }
  .notif-item .data { font-family: monospace; font-size: 0.8rem; color: #334155; }
  
  .hint { color: #64748b; font-style: italic; }

  .test-section {
    background: #fefce8;
    padding: 0.5rem 1rem;
    border-radius: 6px;
    margin: 1rem 0;
  }

  .orders-list {
    list-style: none;
    padding: 0;
    max-height: 120px;
    overflow-y: auto;
    font-size: 0.85rem;
  }

  .orders-list li {
    padding: 4px 8px;
    border-bottom: 1px solid #e2e8f0;
  }

  .orders-list li.current {
    background: #dbeafe;
    font-weight: bold;
  }
  
  pre { 
    background: #0f172a; 
    color: #e0f2fe; 
    padding: 0.75rem; 
    border-radius: 6px; 
    font-size: 0.85rem;
    overflow-x: auto;
  }
  
  footer { margin-top: 2rem; font-size: 0.9rem; color: #475569; }
</style>
