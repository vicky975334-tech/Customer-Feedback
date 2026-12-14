(function () {
      'use strict';

      const STORAGE_KEY = 'echoloop_reviews_v1';
      const SQL_LOG_KEY = 'echoloop_sqllog_v1';

      const MOOD_LABELS = {
        1: 'Very Disappointed — Needs urgent attention',
        2: 'Below Expectations — Room to improve',
        3: 'Decent Experience — Good, could be better',
        4: 'Great Experience — Really happy with it!',
        5: 'Outstanding! Loved every bit'
      };

      const INITIAL_REVIEWS = [
        {
          id: 101,
          customer_name: 'Ananya Verma',
          email: 'ananya.v@example.com',
          category: 'Product Quality',
          product: 'EchoPods Pro Wireless',
          rating: 5,
          title: 'Crystal clear sound and super comfortable!',
          comment: 'Used these for a full week during work calls and gym sessions. Battery backup easily crosses 30 hours and the noise cancellation is genuinely impressive.',
          tags: ['Great Quality', 'Value for Money'],
          sentiment: 'Positive',
          status: 'Published',
          helpful: 14,
          helpfulVoted: false,
          reply: 'Thank you so much, Ananya! Thrilled to hear EchoPods Pro are keeping up with your routine.',
          created_at: '2026-12-13 18:20:00'
        },
        {
          id: 102,
          customer_name: 'Rohan Deshmukh',
          email: 'rohan.d@example.com',
          category: 'Delivery',
          product: 'SmartDesk Standing Table',
          rating: 4,
          title: 'Smooth build quality, delivery took an extra day',
          comment: 'The motorized desk is rock solid and whisper quiet. Packaging was top-notch, though courier tracking updated a bit late by 24 hours.',
          tags: ['Great Quality', 'Easy to Use'],
          sentiment: 'Positive',
          status: 'Published',
          helpful: 8,
          helpfulVoted: false,
          reply: 'Thanks for the honest feedback, Rohan! We are working with our courier partner to make live tracking faster.',
          created_at: '2026-12-12 14:05:00'
        },
        {
          id: 103,
          customer_name: 'Meera Nair',
          email: 'meera.nair@example.com',
          category: 'Customer Support',
          product: 'CloudSync Annual Plan',
          rating: 5,
          title: 'Support resolved my billing issue in 4 minutes!',
          comment: 'Accidentally selected the wrong team tier during checkout. The live support agent fixed my invoice immediately without any hassle.',
          tags: ['Helpful Support', 'Easy to Use'],
          sentiment: 'Positive',
          status: 'Published',
          helpful: 11,
          helpfulVoted: false,
          reply: '',
          created_at: '2026-12-11 11:42:00'
        },
        {
          id: 104,
          customer_name: 'Kabir Malhotra',
          email: 'kabir.m@example.com',
          category: 'UI/UX & Website',
          product: 'EchoLoop Mobile Portal',
          rating: 3,
          title: 'Clean interface, would love invoice PDF filter',
          comment: 'The dashboard looks super sleek and loads fast on mobile. Adding a one-click date range filter on invoices would make it a 5-star experience.',
          tags: ['Easy to Use', 'Needs Improvement'],
          sentiment: 'Neutral',
          status: 'Pending',
          helpful: 5,
          helpfulVoted: false,
          reply: '',
          created_at: '2026-12-10 16:30:00'
        },
        {
          id: 105,
          customer_name: 'Priya Kulkarni',
          email: 'priya.k@example.com',
          category: 'Pricing',
          product: 'Pro Analytics Add-on',
          rating: 2,
          title: 'Great features but pricing feels steep for solo creators',
          comment: 'The sentiment charts are really useful, however a smaller starter tier for freelancers would be much fairer than the full agency bundle.',
          tags: ['Needs Improvement'],
          sentiment: 'Negative',
          status: 'Pending',
          helpful: 9,
          helpfulVoted: false,
          reply: '',
          created_at: '2026-12-09 09:15:00'
        },
        {
          id: 106,
          customer_name: 'Siddharth Joshi',
          email: 'sid.joshi@example.com',
          category: 'Delivery',
          product: 'AeroFit Watch S3',
          rating: 5,
          title: 'Delivered in 18 hours — unboxing felt premium',
          comment: 'Ordered late evening and received it before lunch the next day. Display brightness outdoors is amazing and strap feels super light.',
          tags: ['Fast Delivery', 'Great Quality', 'Value for Money'],
          sentiment: 'Positive',
          status: 'Published',
          helpful: 16,
          helpfulVoted: false,
          reply: 'Glad it reached you super fast, Siddharth! Enjoy your new AeroFit Watch S3.',
          created_at: '2026-12-08 20:10:00'
        }
      ];

      const SQL_SCHEMA = `CREATE DATABASE IF NOT EXISTS echoloop_db;
USE echoloop_db;

CREATE TABLE customer_reviews (
  id INT AUTO_INCREMENT PRIMARY KEY,
  customer_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL,
  category VARCHAR(80) NOT NULL,
  product VARCHAR(150) NOT NULL,
  rating TINYINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title VARCHAR(200) NOT NULL,
  comment TEXT NOT NULL,
  tags VARCHAR(255) DEFAULT '',
  sentiment ENUM('Positive','Neutral','Negative') NOT NULL,
  status ENUM('Published','Pending','Flagged') DEFAULT 'Published',
  helpful_count INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE review_replies (
  reply_id INT AUTO_INCREMENT PRIMARY KEY,
  review_id INT NOT NULL,
  reply_text TEXT NOT NULL,
  replied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (review_id) REFERENCES customer_reviews(id) ON DELETE CASCADE
);`;

      // App State
      let reviews = [];
      let sqlLogs = [];
      let selectedRating = 5;
      let selectedTags = new Set();
      let ratingChartInstance = null;
      let sentimentChartInstance = null;

      // Safe LocalStorage Helpers
      function loadState() {
        try {
          const saved = localStorage.getItem(STORAGE_KEY);
          const savedLogs = localStorage.getItem(SQL_LOG_KEY);
          reviews = saved ? JSON.parse(saved) : JSON.parse(JSON.stringify(INITIAL_REVIEWS));
          sqlLogs = savedLogs ? JSON.parse(savedLogs) : [
            {
              time: formatTimeNow(),
              type: 'INIT',
              sql: `-- Loaded ${reviews.length} rows into customer_reviews table`
            }
          ];
        } catch (err) {
          reviews = JSON.parse(JSON.stringify(INITIAL_REVIEWS));
          sqlLogs = [{ time: formatTimeNow(), type: 'INIT', sql: '-- In-memory SQL engine initialized' }];
        }
      }

      function saveState() {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(reviews));
          localStorage.setItem(SQL_LOG_KEY, JSON.stringify(sqlLogs.slice(0, 40)));
        } catch (err) {
          // Safe fallback in restricted iframes
        }
      }

      function formatTimeNow() {
        const d = new Date();
        return d.toTimeString().split(' ')[0];
      }

      function formatTimestampNow() {
        const d = new Date();
        const pad = (n) => String(n).padStart(2, '0');
        return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
      }

      function sqlEscape(str) {
        return String(str || '').replace(/'/g, "''");
      }

      function htmlEscape(str) {
        const div = document.createElement('div');
        div.textContent = String(str == null ? '' : str);
        return div.innerHTML;
      }

      function logSql(type, query) {
        sqlLogs.unshift({ time: formatTimeNow(), type, sql: query });
        if (sqlLogs.length > 40) sqlLogs.pop();
        saveState();
        renderSqlLogs();
      }

      function computeSentiment(rating) {
        if (rating >= 4) return 'Positive';
        if (rating === 3) return 'Neutral';
        return 'Negative';
      }

      // Toast Notification
      function showToast(message, tone = 'success') {
        const container = document.getElementById('toastContainer');
        const toast = document.createElement('div');
        const toneStyles = {
          success: 'border-emerald-200 bg-white/95 text-slate-800',
          info: 'border-indigo-200 bg-white/95 text-slate-800',
          danger: 'border-rose-200 bg-white/95 text-slate-800'
        };
        const iconColor = tone === 'success' ? 'text-emerald-500' : tone === 'danger' ? 'text-rose-500' : 'text-indigo-500';
        const iconName = tone === 'success' ? 'check-circle-2' : tone === 'danger' ? 'trash-2' : 'info';

        toast.className = `toast-enter pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-2xl border shadow-xl backdrop-blur-md ${toneStyles[tone] || toneStyles.info}`;
        toast.innerHTML = `<i data-lucide="${iconName}" class="w-5 h-5 shrink-0 ${iconColor}"></i><span class="text-xs sm:text-sm font-semibold">${htmlEscape(message)}</span>`;
        container.appendChild(toast);
        if (window.lucide) lucide.createIcons({ nodes: [toast] });

        setTimeout(() => {
          toast.style.opacity = '0';
          toast.style.transform = 'translateY(10px)';
          toast.style.transition = 'all 0.25s ease';
          setTimeout(() => toast.remove(), 260);
        }, 3200);
      }

      // Navigation View Switcher
      function switchView(viewName) {
        document.querySelectorAll('.view-section').forEach((sec) => {
          sec.classList.toggle('active', sec.id === `view-${viewName}`);
        });
        document.querySelectorAll('.nav-pill').forEach((btn) => {
          btn.classList.toggle('active', btn.dataset.view === viewName);
        });
        document.getElementById('mobileMenu').classList.add('hidden');
        window.scrollTo({ top: 0, behavior: 'smooth' });

        if (viewName === 'dashboard') {
          updateDashboard();
        } else if (viewName === 'reviews') {
          renderReviewsList();
        } else if (viewName === 'sql') {
          runSqlQuery(document.getElementById('sqlQueryInput').value);
          renderSqlLogs();
        }
      }

      // Render Stars Helper
      function renderStarsHtml(rating, sizeClass = 'w-4 h-4') {
        let out = '';
        for (let i = 1; i <= 5; i++) {
          const filled = i <= rating ? 'text-amber-400 fill-amber-400' : 'text-slate-300';
          out += `<svg class="${sizeClass} ${filled} inline-block" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>`;
        }
        return out;
      }

      function getInitials(name) {
        return String(name || 'U')
          .trim()
          .split(/\s+/)
          .slice(0, 2)
          .map((p) => p[0].toUpperCase())
          .join('');
      }

      function getAvatarGradient(id) {
        const grads = [
          'from-indigo-500 to-sky-400',
          'from-emerald-500 to-teal-400',
          'from-rose-500 to-orange-400',
          'from-violet-500 to-fuchsia-400',
          'from-blue-500 to-cyan-400'
        ];
        return grads[Math.abs(Number(id) || 0) % grads.length];
      }

      function getSentimentBadge(sentiment) {
        if (sentiment === 'Positive') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
        if (sentiment === 'Neutral') return 'bg-amber-50 text-amber-700 border-amber-200';
        return 'bg-rose-50 text-rose-700 border-rose-200';
      }

      function getStatusBadge(status) {
        if (status === 'Published') return 'bg-sky-50 text-sky-700 border-sky-200';
        if (status === 'Pending') return 'bg-amber-50 text-amber-700 border-amber-200';
        return 'bg-rose-50 text-rose-700 border-rose-200';
      }

      // ==================== DASHBOARD & CHARTS ====================
      function updateDashboard() {
        const total = reviews.length;
        const avg = total > 0 ? reviews.reduce((sum, r) => sum + Number(r.rating), 0) / total : 0;
        const positiveCount = reviews.filter((r) => r.sentiment === 'Positive').length;
        const neutralCount = reviews.filter((r) => r.sentiment === 'Neutral').length;
        const negativeCount = reviews.filter((r) => r.sentiment === 'Negative').length;
        const posPct = total > 0 ? Math.round((positiveCount / total) * 100) : 0;
        const negPct = total > 0 ? Math.round((negativeCount / total) * 100) : 0;
        const nps = posPct - negPct;

        const repliedCount = reviews.filter((r) => r.reply && r.reply.trim().length > 0).length;
        const pendingCount = reviews.filter((r) => r.status === 'Pending').length;
        const respRate = total > 0 ? Math.round((repliedCount / total) * 100) : 0;

        document.getElementById('navReviewCount').textContent = total;
        document.getElementById('kpiTotal').textContent = total;
        document.getElementById('kpiAvgRating').textContent = avg.toFixed(1);
        document.getElementById('kpiStarPreview').innerHTML = renderStarsHtml(Math.round(avg), 'w-4 h-4');
        document.getElementById('kpiPositive').textContent = `${posPct}%`;
        document.getElementById('kpiNpsBadge').textContent = `NPS ${nps >= 0 ? '+' : ''}${nps}`;
        document.getElementById('kpiPositiveBar').style.width = `${posPct}%`;
        document.getElementById('kpiResponseRate').textContent = `${respRate}%`;
        document.getElementById('kpiPendingText').textContent = `${pendingCount} pending`;

        renderCharts([
          reviews.filter((r) => r.rating === 5).length,
          reviews.filter((r) => r.rating === 4).length,
          reviews.filter((r) => r.rating === 3).length,
          reviews.filter((r) => r.rating === 2).length,
          reviews.filter((r) => r.rating === 1).length
        ], [positiveCount, neutralCount, negativeCount]);

        // Render top 3 recent reviews
        const recentWrap = document.getElementById('dashboardRecentList');
        const recent = [...reviews].sort((a, b) => b.id - a.id).slice(0, 3);
        if (recent.length === 0) {
          recentWrap.innerHTML = `<div class="col-span-full text-center py-8 text-sm text-slate-500">No reviews yet. Submit your first review!</div>`;
        } else {
          recentWrap.innerHTML = recent.map((r) => `
            <div class="rounded-2xl bg-white/75 border border-white p-4 shadow-sm hover:shadow-md transition-all flex flex-col justify-between gap-3">
              <div class="space-y-2">
                <div class="flex items-center justify-between gap-2">
                  <div class="flex items-center gap-2.5 min-w-0">
                    <div class="w-9 h-9 rounded-xl bg-gradient-to-br ${getAvatarGradient(r.id)} text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-sm">${getInitials(r.customer_name)}</div>
                    <div class="min-w-0">
                      <p class="text-sm font-bold text-slate-900 truncate">${htmlEscape(r.customer_name)}</p>
                      <p class="text-[11px] text-slate-500 truncate">${htmlEscape(r.product)}</p>
                    </div>
                  </div>
                  <span class="px-2 py-0.5 rounded-full text-[10px] font-bold border ${getSentimentBadge(r.sentiment)}">${htmlEscape(r.sentiment)}</span>
                </div>
                <div class="flex items-center gap-1">${renderStarsHtml(r.rating, 'w-3.5 h-3.5')}</div>
                <h4 class="text-sm font-bold text-slate-800 line-clamp-1">${htmlEscape(r.title)}</h4>
                <p class="text-xs text-slate-600 line-clamp-2 leading-relaxed">${htmlEscape(r.comment)}</p>
              </div>
              <div class="flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-slate-100">
                <span>${htmlEscape(r.category)}</span>
                <span>${r.reply ? 'Replied' : 'Awaiting reply'}</span>
              </div>
            </div>
          `).join('');
        }
      }

      function renderCharts(starCounts, sentimentCounts) {
        if (typeof Chart === 'undefined') return;

        const ratingCtx = document.getElementById('ratingChart').getContext('2d');
        if (ratingChartInstance) ratingChartInstance.destroy();
        ratingChartInstance = new Chart(ratingCtx, {
          type: 'bar',
          data: {
            labels: ['5 Stars', '4 Stars', '3 Stars', '2 Stars', '1 Star'],
            datasets: [{
              label: 'Reviews',
              data: starCounts,
              backgroundColor: [
                'rgba(16, 185, 129, 0.85)',
                'rgba(14, 165, 233, 0.85)',
                'rgba(99, 102, 241, 0.85)',
                'rgba(245, 158, 11, 0.85)',
                'rgba(244, 63, 94, 0.85)'
              ],
              borderRadius: 12,
              borderSkipped: false,
              barThickness: 32
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: { display: false },
              tooltip: {
                backgroundColor: 'rgba(15, 23, 42, 0.9)',
                padding: 10,
                cornerRadius: 10
              }
            },
            scales: {
              y: {
                beginAtZero: true,
                ticks: { stepSize: 1, color: '#64748b', font: { family: 'Inter', size: 11 } },
                grid: { color: 'rgba(148, 163, 184, 0.16)' }
              },
              x: {
                ticks: { color: '#475569', font: { family: 'Inter', size: 12, weight: '600' } },
                grid: { display: false }
              }
            }
          }
        });

        const sentimentCtx = document.getElementById('sentimentChart').getContext('2d');
        if (sentimentChartInstance) sentimentChartInstance.destroy();
        sentimentChartInstance = new Chart(sentimentCtx, {
          type: 'doughnut',
          data: {
            labels: ['Positive', 'Neutral', 'Negative'],
            datasets: [{
              data: sentimentCounts,
              backgroundColor: ['#10b981', '#f59e0b', '#f43f5e'],
              borderColor: '#ffffff',
              borderWidth: 3,
              hoverOffset: 8
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '66%',
            plugins: {
              legend: {
                position: 'bottom',
                labels: {
                  padding: 18,
                  usePointStyle: true,
                  pointStyle: 'circle',
                  color: '#334155',
                  font: { family: 'Inter', size: 12, weight: '600' }
                }
              }
            }
          }
        });
      }

      // ==================== REVIEWS LIST & CRUD ====================
      function getFilteredReviews() {
        const q = document.getElementById('searchInput').value.trim().toLowerCase();
        const rating = document.getElementById('filterRating').value;
        const category = document.getElementById('filterCategory').value;
        const status = document.getElementById('filterStatus').value;
        const sort = document.getElementById('sortBy').value;

        let list = reviews.filter((r) => {
          if (rating !== 'all' && Number(r.rating) !== Number(rating)) return false;
          if (category !== 'all' && r.category !== category) return false;
          if (status !== 'all' && r.status !== status) return false;
          if (q) {
            const hay = `${r.customer_name} ${r.email} ${r.product} ${r.category} ${r.title} ${r.comment} ${(r.tags || []).join(' ')}`.toLowerCase();
            if (!hay.includes(q)) return false;
          }
          return true;
        });

        if (sort === 'newest') list.sort((a, b) => b.id - a.id);
        else if (sort === 'highest') list.sort((a, b) => b.rating - a.rating || b.id - a.id);
        else if (sort === 'lowest') list.sort((a, b) => a.rating - b.rating || b.id - a.id);
        else if (sort === 'helpful') list.sort((a, b) => b.helpful - a.helpful || b.id - a.id);

        return list;
      }

      function renderReviewsList() {
        const list = getFilteredReviews();
        const container = document.getElementById('reviewsListContainer');
        document.getElementById('filterSummaryText').textContent = `Showing ${list.length} of ${reviews.length} reviews`;
        document.getElementById('navReviewCount').textContent = reviews.length;

        if (list.length === 0) {
          container.innerHTML = `
            <div class="glass-card rounded-3xl p-10 text-center space-y-3">
              <div class="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-500 flex items-center justify-center mx-auto">
                <i data-lucide="search-x" class="w-7 h-7"></i>
              </div>
              <h3 class="font-display text-lg font-bold text-slate-900">No matching reviews found</h3>
              <p class="text-sm text-slate-500">Try clearing your search filters or add a new customer review.</p>
            </div>`;
          if (window.lucide) lucide.createIcons({ nodes: [container] });
          return;
        }

        container.innerHTML = list.map((r) => `
          <article class="glass-card glass-card-hover rounded-3xl p-5 sm:p-6 space-y-4" data-review-id="${r.id}">
            <div class="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div class="flex items-start gap-3">
                <div class="w-11 h-11 rounded-2xl bg-gradient-to-br ${getAvatarGradient(r.id)} text-white font-display font-extrabold text-sm flex items-center justify-center shrink-0 shadow-md">
                  ${getInitials(r.customer_name)}
                </div>
                <div>
                  <div class="flex flex-wrap items-center gap-2">
                    <h3 class="font-display text-base font-bold text-slate-900">${htmlEscape(r.customer_name)}</h3>
                    <span class="text-xs text-slate-400">&bull;</span>
                    <span class="text-xs font-semibold text-indigo-600">${htmlEscape(r.product)}</span>
                    <span class="px-2 py-0.5 rounded-full text-[10px] font-bold border bg-slate-50 text-slate-600 border-slate-200">#${r.id}</span>
                  </div>
                  <div class="flex flex-wrap items-center gap-2 mt-1">
                    <div class="flex items-center gap-0.5">${renderStarsHtml(r.rating, 'w-4 h-4')}</div>
                    <span class="text-xs font-bold text-slate-700">${r.rating}.0</span>
                    <span class="text-xs text-slate-400">&bull;</span>
                    <span class="text-xs text-slate-500">${htmlEscape(r.category)}</span>
                    <span class="text-xs text-slate-400">&bull;</span>
                    <span class="text-xs text-slate-400">${htmlEscape(r.created_at)}</span>
                  </div>
                </div>
              </div>

              <div class="flex flex-wrap items-center gap-2">
                <span class="px-2.5 py-1 rounded-full text-[11px] font-bold border ${getSentimentBadge(r.sentiment)}">${htmlEscape(r.sentiment)}</span>
                <select data-action="status" data-id="${r.id}" class="px-2.5 py-1 rounded-full text-[11px] font-bold border cursor-pointer focus:outline-none ${getStatusBadge(r.status)}">
                  <option value="Published" ${r.status === 'Published' ? 'selected' : ''}>Published</option>
                  <option value="Pending" ${r.status === 'Pending' ? 'selected' : ''}>Pending</option>
                  <option value="Flagged" ${r.status === 'Flagged' ? 'selected' : ''}>Flagged</option>
                </select>
              </div>
            </div>

            <div class="space-y-1.5">
              <h4 class="font-display text-base font-bold text-slate-900">${htmlEscape(r.title)}</h4>
              <p class="text-sm text-slate-600 leading-relaxed">${htmlEscape(r.comment)}</p>
            </div>

            ${(r.tags && r.tags.length > 0) ? `
              <div class="flex flex-wrap gap-1.5">
                ${r.tags.map((t) => `<span class="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50/80 text-indigo-700 border border-indigo-100">${htmlEscape(t)}</span>`).join('')}
              </div>` : ''}

            ${r.reply ? `
              <div class="rounded-2xl bg-gradient-to-r from-indigo-50/80 to-sky-50/80 border border-indigo-100/90 p-3.5 flex items-start gap-3">
                <div class="w-7 h-7 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 mt-0.5">
                  <i data-lucide="corner-down-right" class="w-4 h-4"></i>
                </div>
                <div class="space-y-0.5">
                  <p class="text-[11px] font-bold uppercase tracking-wider text-indigo-700">Official Team Reply</p>
                  <p class="text-xs sm:text-sm text-slate-700 leading-relaxed">${htmlEscape(r.reply)}</p>
                </div>
              </div>` : ''}

            <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/60">
              <button type="button" data-action="helpful" data-id="${r.id}" class="btn-glass inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold ${r.helpfulVoted ? 'border-indigo-400 text-indigo-700 bg-indigo-50/80' : ''}">
                <i data-lucide="thumbs-up" class="w-3.5 h-3.5"></i>
                <span>Helpful (${r.helpful})</span>
              </button>

              <div class="flex flex-wrap items-center gap-2">
                <button type="button" data-action="reply" data-id="${r.id}" class="btn-glass inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold">
                  <i data-lucide="message-circle-reply" class="w-3.5 h-3.5 text-indigo-600"></i>
                  <span>${r.reply ? 'Edit Reply' : 'Reply'}</span>
                </button>
                <button type="button" data-action="edit" data-id="${r.id}" class="btn-glass inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold">
                  <i data-lucide="pencil" class="w-3.5 h-3.5 text-sky-600"></i>
                  <span>Edit</span>
                </button>
                <button type="button" data-action="delete" data-id="${r.id}" class="btn-glass inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold hover:border-rose-300 hover:text-rose-600">
                  <i data-lucide="trash-2" class="w-3.5 h-3.5 text-rose-500"></i>
                  <span>Delete</span>
                </button>
              </div>
            </div>
          </article>
        `).join('');

        if (window.lucide) lucide.createIcons({ nodes: [container] });
      }

      // ==================== MODAL HANDLERS ====================
      function openModal(title, bodyHtml) {
        document.getElementById('modalTitle').textContent = title;
        const body = document.getElementById('modalBody');
        body.innerHTML = bodyHtml;
        const modal = document.getElementById('actionModal');
        modal.classList.remove('hidden');
        modal.classList.add('flex');
        if (window.lucide) lucide.createIcons({ nodes: [body] });
      }

      function closeModal() {
        const modal = document.getElementById('actionModal');
        modal.classList.add('hidden');
        modal.classList.remove('flex');
      }

      function openReplyModal(review) {
        openModal(`Reply to ${review.customer_name}`, `
          <div class="rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5 text-xs text-slate-600 space-y-1">
            <p class="font-bold text-slate-800">${htmlEscape(review.title)}</p>
            <p>${htmlEscape(review.comment)}</p>
          </div>
          <div>
            <label for="replyTextarea" class="block text-xs font-bold text-slate-700 mb-1.5">Your Official Response</label>
            <textarea id="replyTextarea" rows="4" placeholder="Write a warm, helpful response..." class="glass-input w-full px-3.5 py-2.5 rounded-xl text-sm text-slate-900">${htmlEscape(review.reply || '')}</textarea>
          </div>
          <div class="flex justify-end gap-2">
            <button type="button" id="modalCancelBtn" class="btn-glass px-4 py-2 rounded-xl text-xs font-bold">Cancel</button>
            <button type="button" id="modalSaveReplyBtn" class="btn-primary px-5 py-2 rounded-xl text-xs font-bold">Save Reply &amp; Sync SQL</button>
          </div>
        `);

        document.getElementById('modalCancelBtn').addEventListener('click', closeModal);
        document.getElementById('modalSaveReplyBtn').addEventListener('click', () => {
          const text = document.getElementById('replyTextarea').value.trim();
          review.reply = text;
          saveState();
          logSql('INSERT', `INSERT INTO review_replies (review_id, reply_text) VALUES (${review.id}, '${sqlEscape(text)}');`);
          closeModal();
          renderReviewsList();
          updateDashboard();
          showToast('Reply saved and logged to SQL!', 'success');
        });
      }

      function openEditModal(review) {
        openModal(`Edit Review #${review.id}`, `
          <div class="space-y-3">
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">Rating (1-5)</label>
                <select id="editRating" class="glass-input w-full px-3 py-2 rounded-xl text-sm">
                  ${[5, 4, 3, 2, 1].map((n) => `<option value="${n}" ${review.rating === n ? 'selected' : ''}>${n} Stars</option>`).join('')}
                </select>
              </div>
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">Category</label>
                <select id="editCategory" class="glass-input w-full px-3 py-2 rounded-xl text-sm">
                  ${['Product Quality', 'Delivery', 'Customer Support', 'UI/UX & Website', 'Pricing'].map((c) => `<option value="${c}" ${review.category === c ? 'selected' : ''}>${c}</option>`).join('')}
                </select>
              </div>
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">Headline</label>
              <input id="editTitle" type="text" value="${htmlEscape(review.title)}" class="glass-input w-full px-3.5 py-2 rounded-xl text-sm" />
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">Comment</label>
              <textarea id="editComment" rows="3" class="glass-input w-full px-3.5 py-2 rounded-xl text-sm">${htmlEscape(review.comment)}</textarea>
            </div>
          </div>
          <div class="flex justify-end gap-2 pt-1">
            <button type="button" id="modalCancelBtn" class="btn-glass px-4 py-2 rounded-xl text-xs font-bold">Cancel</button>
            <button type="button" id="modalSaveEditBtn" class="btn-primary px-5 py-2 rounded-xl text-xs font-bold">Update Record</button>
          </div>
        `);

        document.getElementById('modalCancelBtn').addEventListener('click', closeModal);
        document.getElementById('modalSaveEditBtn').addEventListener('click', () => {
          const newRating = Number(document.getElementById('editRating').value);
          const newCat = document.getElementById('editCategory').value;
          const newTitle = document.getElementById('editTitle').value.trim();
          const newComment = document.getElementById('editComment').value.trim();
          if (!newTitle || !newComment) {
            showToast('Headline and comment cannot be empty.', 'danger');
            return;
          }
          review.rating = newRating;
          review.category = newCat;
          review.title = newTitle;
          review.comment = newComment;
          review.sentiment = computeSentiment(newRating);
          saveState();
          logSql('UPDATE', `UPDATE customer_reviews SET rating = ${newRating}, category = '${sqlEscape(newCat)}', sentiment = '${review.sentiment}', title = '${sqlEscape(newTitle)}' WHERE id = ${review.id};`);
          closeModal();
          renderReviewsList();
          updateDashboard();
          showToast(`Review #${review.id} updated in SQL!`, 'success');
        });
      }

      function openDeleteModal(review) {
        openModal('Delete Customer Review?', `
          <p class="text-sm text-slate-600">Are you sure you want to permanently remove <strong>${htmlEscape(review.customer_name)}</strong>'s review (#${review.id})? This will execute a <span class="font-mono-code text-rose-600">DELETE</span> query.</p>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" id="modalCancelBtn" class="btn-glass px-4 py-2 rounded-xl text-xs font-bold">Cancel</button>
            <button type="button" id="modalConfirmDeleteBtn" class="px-5 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-md transition-all">Delete Review</button>
          </div>
        `);

        document.getElementById('modalCancelBtn').addEventListener('click', closeModal);
        document.getElementById('modalConfirmDeleteBtn').addEventListener('click', () => {
          reviews = reviews.filter((r) => r.id !== review.id);
          saveState();
          logSql('DELETE', `DELETE FROM customer_reviews WHERE id = ${review.id};`);
          closeModal();
          renderReviewsList();
          updateDashboard();
          showToast(`Review #${review.id} deleted.`, 'danger');
        });
      }

      // ==================== SQL ENGINE & EXPORT ====================
      function runSqlQuery(rawQuery) {
        const q = (rawQuery || '').trim();
        const wrap = document.getElementById('sqlResultTableWrap');
        const meta = document.getElementById('sqlResultMeta');

        let rows = [];
        let columns = [];

        const lower = q.toLowerCase();

        if (lower.includes('group by category')) {
          const groups = {};
          reviews.forEach((r) => {
            if (!groups[r.category]) groups[r.category] = { sum: 0, count: 0 };
            groups[r.category].sum += Number(r.rating);
            groups[r.category].count += 1;
          });
          columns = ['category', 'total_reviews', 'avg_rating'];
          rows = Object.keys(groups).map((cat) => ({
            category: cat,
            total_reviews: groups[cat].count,
            avg_rating: (groups[cat].sum / groups[cat].count).toFixed(2)
          }));
        } else {
          let filtered = [...reviews];
          const ratingGeMatch = lower.match(/rating\s*>=\s*(\d)/);
          const ratingLeMatch = lower.match(/rating\s*<=\s*(\d)/);
          const ratingEqMatch = lower.match(/rating\s*=\s*(\d)/);
          const statusMatch = q.match(/status\s*=\s*'([^']+)'/i);
          const sentimentMatch = q.match(/sentiment\s*=\s*'([^']+)'/i);

          if (ratingGeMatch) filtered = filtered.filter((r) => r.rating >= Number(ratingGeMatch[1]));
          if (ratingLeMatch) filtered = filtered.filter((r) => r.rating <= Number(ratingLeMatch[1]));
          if (ratingEqMatch) filtered = filtered.filter((r) => r.rating === Number(ratingEqMatch[1]));
          if (statusMatch) filtered = filtered.filter((r) => r.status.toLowerCase() === statusMatch[1].toLowerCase());
          if (sentimentMatch) filtered = filtered.filter((r) => r.sentiment.toLowerCase() === sentimentMatch[1].toLowerCase());

          const selectMatch = q.match(/select\s+(.+?)\s+from/i);
          if (selectMatch && selectMatch[1].trim() !== '*') {
            columns = selectMatch[1].split(',').map((c) => c.trim().split(/\s+as\s+/i)[0].trim());
          } else {
            columns = ['id', 'customer_name', 'product', 'category', 'rating', 'sentiment', 'status', 'created_at'];
          }
          rows = filtered.map((r) => {
            const obj = {};
            columns.forEach((col) => {
              obj[col] = r[col] !== undefined ? r[col] : '';
            });
            return obj;
          });
        }

        meta.textContent = `${rows.length} row${rows.length === 1 ? '' : 's'} returned in 0.002s`;

        if (rows.length === 0) {
          wrap.innerHTML = `<div class="p-6 text-center text-xs text-slate-500">Empty set (0 rows matched your SQL filter).</div>`;
          return;
        }

        wrap.innerHTML = `
          <table class="w-full text-left border-collapse text-xs">
            <thead class="bg-indigo-50/70 text-indigo-900 font-mono-code sticky top-0">
              <tr>
                ${columns.map((c) => `<th class="px-4 py-2.5 font-bold border-b border-slate-200/80 whitespace-nowrap">${htmlEscape(c)}</th>`).join('')}
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              ${rows.map((row) => `
                <tr class="hover:bg-indigo-50/40 transition-colors">
                  ${columns.map((c) => `<td class="px-4 py-2.5 text-slate-700 whitespace-nowrap max-w-xs truncate">${htmlEscape(row[c])}</td>`).join('')}
                </tr>
              `).join('')}
            </tbody>
          </table>`;
      }

      function generateFullSqlDump() {
        const inserts = reviews.map((r) => {
          const tagsStr = (r.tags || []).join(', ');
          return `INSERT INTO customer_reviews (id, customer_name, email, category, product, rating, title, comment, tags, sentiment, status, helpful_count, created_at) VALUES (${r.id}, '${sqlEscape(r.customer_name)}', '${sqlEscape(r.email)}', '${sqlEscape(r.category)}', '${sqlEscape(r.product)}', ${r.rating}, '${sqlEscape(r.title)}', '${sqlEscape(r.comment)}', '${sqlEscape(tagsStr)}', '${sqlEscape(r.sentiment)}', '${sqlEscape(r.status)}', ${r.helpful}, '${sqlEscape(r.created_at)}');`;
        }).join('\n');

        const replies = reviews
          .filter((r) => r.reply && r.reply.trim())
          .map((r) => `INSERT INTO review_replies (review_id, reply_text) VALUES (${r.id}, '${sqlEscape(r.reply)}');`)
          .join('\n');

        return `-- EchoLoop Customer Feedback & Review Management SQL Dump\n-- Generated: ${formatTimestampNow()}\n\n${SQL_SCHEMA}\n\n-- Customer Reviews Seed Data\n${inserts}\n\n-- Official Replies\n${replies || '-- No replies yet'}\n`;
      }

      function renderSqlLogs() {
        const logWrap = document.getElementById('sqlLogContainer');
        if (!logWrap) return;
        logWrap.innerHTML = sqlLogs.map((entry) => {
          const badgeColor = entry.type === 'INSERT' ? 'bg-emerald-100 text-emerald-700'
            : entry.type === 'UPDATE' ? 'bg-sky-100 text-sky-700'
            : entry.type === 'DELETE' ? 'bg-rose-100 text-rose-700'
            : 'bg-indigo-100 text-indigo-700';
          return `
            <div class="rounded-2xl bg-white/85 border border-slate-200/70 p-3 space-y-1">
              <div class="flex items-center justify-between text-[10px]">
                <span class="px-2 py-0.5 rounded-full font-bold ${badgeColor}">${htmlEscape(entry.type)}</span>
                <span class="font-mono-code text-slate-400">${htmlEscape(entry.time)}</span>
              </div>
              <p class="font-mono-code text-[11px] text-slate-700 break-all leading-relaxed">${htmlEscape(entry.sql)}</p>
            </div>`;
        }).join('');
      }

      function triggerDownload(filename, content, mimeType) {
        const blob = new Blob([content], { type: mimeType });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
      }

      function copyToClipboard(text) {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(
            () => showToast('SQL dump copied to clipboard!', 'success'),
            () => fallbackCopy(text)
          );
        } else {
          fallbackCopy(text);
        }
      }

      function fallbackCopy(text) {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try {
          document.execCommand('copy');
          showToast('SQL dump copied to clipboard!', 'success');
        } catch (e) {
          showToast('Could not copy automatically. Use Download .SQL instead.', 'info');
        }
        ta.remove();
      }

      // ==================== STAR RATING & FORM ====================
      function updateStarUi(val) {
        selectedRating = val;
        document.querySelectorAll('#starRatingInput .star-btn').forEach((btn) => {
          const s = Number(btn.dataset.star);
          btn.classList.toggle('selected', s <= val);
          btn.classList.toggle('text-slate-300', s > val);
        });
        document.getElementById('starMoodLabel').textContent = MOOD_LABELS[val] || '';
      }

      function resetFeedbackForm() {
        document.getElementById('feedbackForm').reset();
        selectedTags.clear();
        document.querySelectorAll('#tagChipContainer .tag-chip').forEach((chip) => chip.classList.remove('selected'));
        updateStarUi(5);
      }

      // ==================== EVENT BINDINGS ====================
      function bindEvents() {
        // Navigation pills (desktop & mobile)
        document.querySelectorAll('.nav-pill').forEach((btn) => {
          btn.addEventListener('click', () => switchView(btn.dataset.view));
        });

        document.getElementById('brandLogoBtn').addEventListener('click', () => switchView('dashboard'));
        document.getElementById('quickAddBtn').addEventListener('click', () => switchView('submit'));
        document.getElementById('heroSubmitBtn').addEventListener('click', () => switchView('submit'));
        document.getElementById('heroSqlBtn').addEventListener('click', () => switchView('sql'));
        document.getElementById('viewAllReviewsBtn').addEventListener('click', () => switchView('reviews'));
        document.getElementById('reviewsAddBtn').addEventListener('click', () => switchView('submit'));

        // Mobile Menu
        document.getElementById('mobileMenuBtn').addEventListener('click', () => {
          document.getElementById('mobileMenu').classList.toggle('hidden');
        });

        // Filters & Search
        ['searchInput', 'filterRating', 'filterCategory', 'filterStatus', 'sortBy'].forEach((id) => {
          document.getElementById(id).addEventListener('input', renderReviewsList);
          document.getElementById(id).addEventListener('change', renderReviewsList);
        });

        document.getElementById('resetFiltersBtn').addEventListener('click', () => {
          document.getElementById('searchInput').value = '';
          document.getElementById('filterRating').value = 'all';
          document.getElementById('filterCategory').value = 'all';
          document.getElementById('filterStatus').value = 'all';
          document.getElementById('sortBy').value = 'newest';
          renderReviewsList();
          showToast('Filters reset.', 'info');
        });

        // Delegated actions on Reviews List
        const reviewsContainer = document.getElementById('reviewsListContainer');
        reviewsContainer.addEventListener('click', (e) => {
          const btn = e.target.closest('button[data-action]');
          if (!btn) return;
          const id = Number(btn.dataset.id);
          const action = btn.dataset.action;
          const review = reviews.find((r) => r.id === id);
          if (!review) return;

          if (action === 'helpful') {
            review.helpfulVoted = !review.helpfulVoted;
            review.helpful += review.helpfulVoted ? 1 : -1;
            saveState();
            logSql('UPDATE', `UPDATE customer_reviews SET helpful_count = ${review.helpful} WHERE id = ${review.id};`);
            renderReviewsList();
          } else if (action === 'reply') {
            openReplyModal(review);
          } else if (action === 'edit') {
            openEditModal(review);
          } else if (action === 'delete') {
            openDeleteModal(review);
          }
        });

        reviewsContainer.addEventListener('change', (e) => {
          const sel = e.target.closest('select[data-action="status"]');
          if (!sel) return;
          const id = Number(sel.dataset.id);
          const review = reviews.find((r) => r.id === id);
          if (!review) return;
          review.status = sel.value;
          saveState();
          logSql('UPDATE', `UPDATE customer_reviews SET status = '${sqlEscape(review.status)}' WHERE id = ${review.id};`);
          renderReviewsList();
          updateDashboard();
          showToast(`Status changed to ${review.status}`, 'info');
        });

        // Star Rating Input
        document.querySelectorAll('#starRatingInput .star-btn').forEach((btn) => {
          btn.addEventListener('click', () => updateStarUi(Number(btn.dataset.star)));
        });

        // Tag Chips
        document.querySelectorAll('#tagChipContainer .tag-chip').forEach((chip) => {
          chip.addEventListener('click', () => {
            const tag = chip.dataset.tag;
            if (selectedTags.has(tag)) {
              selectedTags.delete(tag);
              chip.classList.remove('selected');
            } else {
              selectedTags.add(tag);
              chip.classList.add('selected');
            }
          });
        });

        document.getElementById('clearFormBtn').addEventListener('click', resetFeedbackForm);

        // Submit Feedback Form
        document.getElementById('feedbackForm').addEventListener('submit', (e) => {
          e.preventDefault();
          const name = document.getElementById('inputName').value.trim();
          const email = document.getElementById('inputEmail').value.trim();
          const category = document.getElementById('inputCategory').value;
          const product = document.getElementById('inputProduct').value.trim();
          const title = document.getElementById('inputTitle').value.trim();
          const comment = document.getElementById('inputComment').value.trim();

          if (!name || !email || !product || !title || !comment) {
            showToast('Please fill in all required fields.', 'danger');
            return;
          }

          const nextId = reviews.length > 0 ? Math.max(...reviews.map((r) => r.id)) + 1 : 101;
          const sentiment = computeSentiment(selectedRating);
          const tagsArr = Array.from(selectedTags);
          const newReview = {
            id: nextId,
            customer_name: name,
            email,
            category,
            product,
            rating: selectedRating,
            title,
            comment,
            tags: tagsArr,
            sentiment,
            status: 'Published',
            helpful: 0,
            helpfulVoted: false,
            reply: '',
            created_at: formatTimestampNow()
          };

          reviews.unshift(newReview);
          saveState();
          logSql(
            'INSERT',
            `INSERT INTO customer_reviews (id, customer_name, email, category, product, rating, title, comment, tags, sentiment, status) VALUES (${newReview.id}, '${sqlEscape(name)}', '${sqlEscape(email)}', '${sqlEscape(category)}', '${sqlEscape(product)}', ${newReview.rating}, '${sqlEscape(title)}', '${sqlEscape(comment)}', '${sqlEscape(tagsArr.join(', '))}', '${sentiment}', 'Published');`
          );

          if (typeof confetti === 'function') {
            confetti({ particleCount: 70, spread: 68, origin: { y: 0.65 } });
          }

          resetFeedbackForm();
          updateDashboard();
          renderReviewsList();
          showToast('Review submitted & saved to SQL!', 'success');
          switchView('reviews');
        });

        // CSV Export
        document.getElementById('exportCsvBtn').addEventListener('click', () => {
          const headers = ['id', 'customer_name', 'email', 'category', 'product', 'rating', 'sentiment', 'status', 'title', 'comment', 'helpful', 'reply', 'created_at'];
          const csvRows = [headers.join(',')];
          reviews.forEach((r) => {
            const vals = headers.map((h) => `"${String(r[h] == null ? '' : r[h]).replace(/"/g, '""')}"`);
            csvRows.push(vals.join(','));
          });
          triggerDownload('echoloop_reviews.csv', csvRows.join('\n'), 'text/csv;charset=utf-8;');
          showToast('Exported echoloop_reviews.csv!', 'success');
        });

        // SQL Console Controls
        document.getElementById('runSqlBtn').addEventListener('click', () => {
          runSqlQuery(document.getElementById('sqlQueryInput').value);
          showToast('SQL query executed!', 'info');
        });

        document.querySelectorAll('.sql-preset').forEach((btn) => {
          btn.addEventListener('click', () => {
            document.getElementById('sqlQueryInput').value = btn.dataset.sql;
            runSqlQuery(btn.dataset.sql);
          });
        });

        document.getElementById('copySqlDumpBtn').addEventListener('click', () => {
          copyToClipboard(generateFullSqlDump());
        });

        document.getElementById('downloadSqlBtn').addEventListener('click', () => {
          triggerDownload('echoloop_database.sql', generateFullSqlDump(), 'application/sql;charset=utf-8;');
          showToast('Downloaded echoloop_database.sql!', 'success');
        });

        document.getElementById('resetDemoDataBtn').addEventListener('click', () => {
          reviews = JSON.parse(JSON.stringify(INITIAL_REVIEWS));
          sqlLogs = [{ time: formatTimeNow(), type: 'RESET', sql: '-- Demo SQL database restored to 6 sample records' }];
          saveState();
          updateDashboard();
          renderReviewsList();
          runSqlQuery(document.getElementById('sqlQueryInput').value);
          renderSqlLogs();
          showToast('Demo SQL database restored!', 'info');
        });

        // Modal Close
        document.getElementById('closeModalBtn').addEventListener('click', closeModal);
        document.getElementById('actionModal').addEventListener('click', (e) => {
          if (e.target.id === 'actionModal') closeModal();
        });
      }

      // ==================== INIT ====================
      function init() {
        loadState();
        document.getElementById('sqlSchemaBlock').textContent = SQL_SCHEMA;
        updateStarUi(5);
        bindEvents();
        updateDashboard();
        renderReviewsList();
        renderSqlLogs();
        runSqlQuery(document.getElementById('sqlQueryInput').value);
        if (window.lucide) lucide.createIcons();
      }

      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
      } else {
        init();
      }
    })();
