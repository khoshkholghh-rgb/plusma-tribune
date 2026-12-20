(function () {
  /* ۱. انتخابگر گزینه ها (برندینگ ، فنی مهندسی ، تک ، فایننس ، شاپ ، بیزینس) */
  var optBtns = document.querySelectorAll('.eco-opt-btn');
  var optDesc = document.getElementById('eco-opt-desc');
  var optList = document.getElementById('eco-opt-list');
  if (optBtns.length && optDesc && optList) {
    optBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        optBtns.forEach(function (b) {
          var active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        optDesc.textContent = btn.getAttribute('data-desc') || '';
        var items = (btn.getAttribute('data-items') || '').split('||').filter(Boolean);
        optList.textContent = '';
        items.forEach(function (tx) {
          var li = document.createElement('li');
          li.textContent = tx;
          optList.appendChild(li);
        });
      });
    });
  }

  /* ۲. تریبون: فیلتر دسته بندی و جستجوی زنده */
  var trbCats = document.querySelectorAll('.trb-cat-btn');
  var trbSearch = document.getElementById('trb-search');
  var trbCards = document.querySelectorAll('.trb-card');
  if (trbCards.length) {
    var activeCat = 'همه';
    var applyTrbFilter = function () {
      var q = trbSearch ? trbSearch.value.trim() : '';
      trbCards.forEach(function (card) {
        var cat = card.getAttribute('data-cat') || '';
        var txt = card.textContent || '';
        var okCat = activeCat === 'همه' || cat === activeCat;
        var okQ = !q || txt.indexOf(q) !== -1;
        card.hidden = !(okCat && okQ);
      });
    };
    trbCats.forEach(function (btn) {
      btn.addEventListener('click', function () {
        activeCat = btn.getAttribute('data-cat') || 'همه';
        trbCats.forEach(function (b) { b.classList.toggle('is-active', b === btn); });
        applyTrbFilter();
      });
    });
    if (trbSearch) trbSearch.addEventListener('input', applyTrbFilter);
  }

  /* ۳. کلینیک: خودارزیابی سلامت ۴ محوری */
  var cliLvls = document.querySelectorAll('.cli-lvl');
  var cliScoreEl = document.getElementById('cli-score');
  var cliRecEl = document.getElementById('cli-rec');
  if (cliLvls.length && cliScoreEl && cliRecEl) {
    var scores = {};
    var recs = {};
    document.querySelectorAll('.cli-axis').forEach(function (ax) {
      var k = ax.getAttribute('data-axis');
      scores[k] = 2;
      recs[k] = ax.getAttribute('data-rec') || '';
    });
    var updateClinic = function () {
      var keys = Object.keys(scores);
      var sum = keys.reduce(function (a, k) { return a + scores[k]; }, 0);
      var pct = Math.round((sum / (keys.length * 3)) * 100);
      var minKey = keys.reduce(function (a, b) { return scores[a] <= scores[b] ? a : b; });
      cliScoreEl.textContent = 'شاخص آمادگی فعلی: ' + String(pct).replace(/\d/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'[d]; }) + '٪';
      cliRecEl.textContent = recs[minKey] || 'درخواست جلسه عارضه یابی ثبت کنید .';
    };
    cliLvls.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var ax = btn.closest('.cli-axis');
        var k = ax.getAttribute('data-axis');
        var val = Number(btn.getAttribute('data-val') || 2);
        scores[k] = val;
        ax.querySelectorAll('.cli-lvl').forEach(function (b) { b.classList.toggle('is-active', b === btn); });
        updateClinic();
      });
    });
    updateClinic();
  }

  /* ۴. فرم درخواست ارتباط */
  var form = document.getElementById('eco-contact-form');
  var formMsg = document.getElementById('eco-form-msg');
  if (form && formMsg) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = (form.querySelector('[name="name"]') || {}).value || '';
      var phone = (form.querySelector('[name="phone"]') || {}).value || '';
      if (!name.trim() || !phone.trim()) {
        formMsg.textContent = 'لطفا نام و شماره تماس را وارد کنید .';
        return;
      }
      formMsg.textContent = 'درخواست شما ثبت اولیه شد . تیم تخصصی در روزهای کاری ساعت ۸ تا ۱۶ با شما تماس می گیرد .';
      form.reset();
    });
  }
})();
