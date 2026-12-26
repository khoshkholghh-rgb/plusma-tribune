/* پلاسما تریبون — اسکریپت مشترک: جستجوی زنده، جبران هدر معلق و سازگاری تصاویر بیرونی */
(function () {
  "use strict";

  var INDEX = [
    { u: "/cost-investment/rahnamaye-baravord-hazine-sakht/", c: "راهنمای جامع ، هزینه و سرمایه گذاری", t: "راهنمای کامل برآورد هزینه ساخت ساختمان", k: "برآورد هزینه ساخت مصالح دستمزد سرانگشتی دقیق" },
    { u: "/contracts-law/rahnamaye-gharardad-mosharekat-dar-sakht/", c: "راهنمای جامع ، قرارداد و حقوق ساختمان", t: "راهنمای کامل قرارداد مشارکت در ساخت", k: "مشارکت در ساخت قدرالسهم مالک سازنده فسخ" },
    { u: "/building-regulations/rahnamaye-moghararat-melli-sakhteman/", c: "راهنمای جامع ، قوانین ساختمان", t: "راهنمای مقررات ملی ساختمان برای سازندگان", k: "مقررات ملی ساختمان مبحث نظام مهندسی" },
    { u: "/contracting-management/rahnamaye-kontrol-proje-sakhtemani/", c: "راهنمای جامع ، مدیریت پیمانکاری", t: "راهنمای کنترل پروژه ساختمانی", k: "کنترل پروژه زمان بندی پیشرفت ارزش کسب شده" },
    { u: "/project-finance/rahnamaye-jaryan-naghdi-proje/", c: "راهنمای جامع ، مالی پروژه", t: "راهنمای جریان نقدی پروژه ساختمانی", k: "جریان نقدی نقدینگی سود منحنی هزینه" },
    { u: "/quality-engineering/rahnamaye-kontrol-keyfiat-ejraye-sakhteman/", c: "راهنمای جامع ، کیفیت و مهندسی", t: "راهنمای کنترل کیفیت اجرای ساختمان", k: "کنترل کیفیت اجرا بازرسی تحویل itp wir ncr" },
    { u: "/cost-investment/metre-va-baravord-sakhteman/", c: "مقاله ، هزینه و سرمایه گذاری", t: "متره و برآورد ساختمان ؛ ریزمتره و فهرست بها", k: "متره برآورد ریزمتره فهرست بها" },
    { u: "/cost-investment/emkan-sanji-sakht/", c: "مقاله ، هزینه و سرمایه گذاری", t: "امکان سنجی ساخت و ارزیابی خرید زمین", k: "امکان سنجی خرید زمین توجیه اقتصادی" },
    { u: "/contracts-law/sharayet-omoumi-peyman/", c: "مقاله ، قرارداد و حقوق ساختمان", t: "شرایط عمومی پیمان ؛ تعهدهای کارفرما و پیمانکار", k: "شرایط عمومی پیمان کارفرما پیمانکار تعهد" },
    { u: "/contracts-law/tadil-gharardad-peymankari/", c: "مقاله ، قرارداد و حقوق ساختمان", t: "تعدیل قرارداد پیمانکاری چیست و چگونه محاسبه می شود", k: "تعدیل قرارداد پیمانکاری شاخص فرمول" },
    { u: "/building-regulations/mabhas-nouzdahom-sarfe-jouyi-energy/", c: "مقاله ، قوانین ساختمان", t: "مبحث نوزدهم مقررات ملی ؛ صرفه جویی در مصرف انرژی", k: "مبحث نوزدهم انرژی عایق حرارتی پنجره" },
    { u: "/building-regulations/parvane-sakhteman/", c: "مقاله ، قوانین ساختمان", t: "پروانه ساختمان ؛ مراحل اخذ و نکته های پیش از شروع", k: "پروانه ساختمان شهرداری دستور نقشه پایان کار" },
    { u: "/contracting-management/arzesh-kasb-shode/", c: "مقاله ، مدیریت پیمانکاری", t: "ارزش کسب شده در پروژه ساختمانی ؛ شاخص ها و مثال", k: "ارزش کسب شده evm pv ev ac" },
    { u: "/contracting-management/soorat-vaziat-peymankar/", c: "مقاله ، مدیریت پیمانکاری", t: "صورت وضعیت پیمانکار ؛ انواع ، تهیه و خطاهای رایج", k: "صورت وضعیت پیمانکار موقت قطعی کسور" },
    { u: "/project-finance/pish-foroush-sakhteman/", c: "مقاله ، مالی پروژه", t: "پیش فروش ساختمان ؛ نکته های قانونی و مالی برای سازنده", k: "پیش فروش ساختمان قانون نقدینگی" },
    { u: "/project-finance/tamin-mali-proje-sakhtemani/", c: "مقاله ، مالی پروژه", t: "روش های تامین مالی پروژه ساختمانی", k: "تامین مالی تسهیلات صندوق زمین مشارکت" },
    { u: "/quality-engineering/ncr-adam-entebagh/", c: "مقاله ، کیفیت و مهندسی", t: "NCR چیست ؛ مدیریت عدم انطباق در پروژه ساختمانی", k: "ncr عدم انطباق کنترل کیفیت کارگاه" },
    { u: "/quality-engineering/itp-check-list-bazresi/", c: "مقاله ، کیفیت و مهندسی", t: "ITP و چک لیست بازرسی ؛ برنامه ریزی کنترل کیفیت", k: "itp چک لیست بازرسی بتن ریزی نقطه توقف" },
    { u: "/cost-investment/baha-tamam-shode-job-costing/", c: "مقاله ، هزینه و سرمایه گذاری", t: "بهای تمام شده به روش سفارش کار (Job Costing)", k: "بهای تمام شده سفارش کار job costing" },
    { u: "/cost-investment/kharid-goroohi-masaleh/", c: "مقاله ، هزینه و سرمایه گذاری", t: "خرید گروهی مصالح ؛ چگونه هزینه را کاهش دهیم", k: "خرید گروهی مصالح زنجیره تامین" },
    { u: "/cost-investment/tahlil-dade-mehvar-bazar-maskan/", c: "مقاله ، هزینه و سرمایه گذاری", t: "تحلیل بازار مسکن ؛ نگاهی داده محور به روند قیمت", k: "بازار مسکن قیمت داده محور" },
    { u: "/contracting-management/masir-vorood-be-control-proje/", c: "مقاله ، مدیریت پیمانکاری", t: "نقشه راه ورود به حرفه کنترل پروژه", k: "کنترل پروژه شغل زمان بندی" },
    { u: "/contracting-management/zaman-kharid-masaleh-tavarom/", c: "مقاله ، مدیریت پیمانکاری", t: "مدیریت زمان خرید مصالح در شرایط تورمی", k: "تورم خرید مصالح فولاد مس" },
    { u: "/contracting-management/takhir-proje-sakhtemani-iran/", c: "مقاله ، مدیریت پیمانکاری", t: "چرا پروژه های ساختمانی ایران تأخیر می خورند؟", k: "تاخیر پروژه ساختمانی زمان بندی" },
    { u: "/project-finance/samane-moadian-peymankar/", c: "مقاله ، مالی پروژه", t: "سامانه مؤدیان ؛ آنچه هر پیمانکار باید بداند", k: "سامانه مودیان مالیات فاکتور الکترونیکی" },
    { u: "/project-finance/pishbini-jarian-naghdi-proje/", c: "مقاله ، مالی پروژه", t: "پیش بینی جریان نقدی ؛ سپر پروژه در برابر توقف", k: "پیش بینی جریان نقدی شکاف نقدینگی" },
    { u: "/project-finance/soorat-vaziat-irani-narmafzar/", c: "مقاله ، مالی پروژه", t: "صورت وضعیت ایرانی ؛ حلقه گمشده نرم افزارهای جهانی", k: "صورت وضعیت ایرانی نرم افزار مودیان" },
    { u: "/quality-engineering/bim-va-naghshekeshi-sonnati/", c: "مقاله ، کیفیت و مهندسی", t: "آیا BIM جایگزین نقشه کشی سنتی می شود؟", k: "bim نقشه کشی iso 19650" },
    { u: "/quality-engineering/boloogh-bim-lod/", c: "مقاله ، کیفیت و مهندسی", t: "از سه بعدی تا هفت بعدی ؛ نقشه راه بلوغ BIM", k: "بلوغ bim lod 100 500 دیجیتال توین" },
    { u: "/quality-engineering/bazresi-mostaghel-sarmaye-gozari/", c: "مقاله ، کیفیت و مهندسی", t: "چرا بازرسی مستقل سرمایه گذاری است نه هزینه", k: "بازرسی مستقل کنترل کیفیت دوباره کاری" },
    { u: "/quality-engineering/sakhteman-hooshmand-iot/", c: "مقاله ، کیفیت و مهندسی", t: "ساختمان هوشمند و اینترنت اشیا (IoT) در ساخت و ساز", k: "ساختمان هوشمند iot سنسور دیجیتال توین" },
    { u: "/quality-engineering/masaleh-novin-sakhtemani/", c: "مقاله ، کیفیت و مهندسی", t: "مصالح نوین ساختمانی ؛ سبک تر ، مقاوم تر ، سبزتر", k: "مصالح نوین ساختمانی سبک کربن" },
    { u: "/building-regulations/memari-sabz-eghlim-iran/", c: "مقاله ، قوانین ساختمان", t: "معماری سبز در اقلیم ایران ؛ از شعار تا اجرا", k: "معماری سبز اقلیم ایران بادگیر" },
    { u: "/glossary/", c: "مرجع ، واژه نامه", t: "واژه نامه صنعت ساختمان", k: "واژه نامه ریزمتره فهرست بها تعدیل itp ncr bim" },
    { u: "/parvande/", c: "پرونده های تحریریه", t: "پرونده های تخصصی پلاسما تریبون", k: "پرونده تورم قرارداد کیفیت" },
    { u: "/naghshe-rah/", c: "سالن ۲", t: "نقشه راه پروژه ساختمانی ؛ ۸ ایستگاه از ایده تا تحویل", k: "نقشه راه ایستگاه پروژه" },
    { u: "/porsesh/", c: "سالن ۴", t: "پرسش و پاسخ تخصصی صنعت ساختمان", k: "پرسش پاسخ سوال" },
    { u: "/abzar/", c: "سالن ۵", t: "ابزارخانه ، چک لیست ها و محاسبه گرها", k: "ابزارخانه چک لیست تقویم" }
  ];

  function norm(s) {
    return (s || "")
      .toLowerCase()
      .replace(/[ي]/g, "ی")
      .replace(/[ك]/g, "ک")
      .replace(/[\u200c\s]+/g, " ")
      .trim();
  }

  // جستجوی زنده در صفحه اصلی و سالن ها
  document.querySelectorAll("[data-tcv-search]").forEach(function (form) {
    var input = form.querySelector("input[type='search']");
    var box = document.getElementById(form.getAttribute("data-tcv-search"));
    if (!input || !box) return;
    var list = box.querySelector("ul");
    var head = box.querySelector(".tcv-shead");

    function render(q) {
      var nq = norm(q);
      if (!nq) {
        box.hidden = true;
        return;
      }
      var terms = nq.split(" ").filter(Boolean);
      var hits = INDEX.filter(function (item) {
        var hay = norm(item.t + " " + item.c + " " + item.k);
        return terms.every(function (t) { return hay.indexOf(t) !== -1; });
      }).slice(0, 6);

      list.innerHTML = "";
      if (!hits.length) {
        head.textContent = "نتیجه ای برای «" + q + "» پیدا نشد. کلیدواژه دیگری را امتحان کنید.";
      } else {
        head.textContent = hits.length + " نتیجه مرتبط در تریبون:";
        hits.forEach(function (h) {
          var li = document.createElement("li");
          var a = document.createElement("a");
          a.href = h.u;
          a.innerHTML = "<small>" + h.c + "</small><strong>" + h.t + "</strong>";
          li.appendChild(a);
          list.appendChild(li);
        });
      }
      box.hidden = false;
    }

    input.addEventListener("input", function () { render(input.value); });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      render(input.value);
    });
    document.addEventListener("click", function (e) {
      if (!form.contains(e.target) && !box.contains(e.target)) {
        box.hidden = true;
      }
    });
  });

  // جلوگیری از نمایش مربع شکسته برای نشان بیرونی در حالت آفلاین/محدود
  document.querySelectorAll(".enamad-seal img").forEach(function (img) {
    img.addEventListener("error", function () {
      var seal = img.closest(".enamad-seal");
      if (seal) seal.classList.add("is-fallback");
    });
  });

  // فرم های واقعی عمومی (پرسش و پاسخ، خبرنامه، همکاری برند)
  document.querySelectorAll("form[data-trb-form]").forEach(function (form) {
    var endpoint = form.getAttribute("data-trb-form");
    var msgEl = form.querySelector(".trb-form-msg");
    var btn = form.querySelector("button[type='submit']");
    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      if (msgEl) { msgEl.hidden = true; msgEl.className = "trb-form-msg"; }
      var payload = {};
      new FormData(form).forEach(function (v, k) { payload[k] = String(v).trim(); });
      if (btn) btn.disabled = true;
      try {
        var res = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
        var data = await res.json();
        if (!res.ok) throw new Error(data.error || "خطا در ارسال فرم");
        if (msgEl) {
          msgEl.textContent = data.message || "اطلاعات با موفقیت ثبت شد.";
          msgEl.classList.add("is-ok");
          msgEl.hidden = false;
        }
        form.reset();
      } catch (err) {
        if (msgEl) {
          msgEl.textContent = err.message || "ارسال با خطا روبه رو شد.";
          msgEl.classList.add("is-err");
          msgEl.hidden = false;
        }
      } finally {
        if (btn) btn.disabled = false;
      }
    });
  });

  // بانک مسائل و نگاشت به راهنماها در سالن پرسش و پاسخ
  var ibWrap = document.getElementById("trb-issue-bank");
  var ibSearch = document.getElementById("trb-issue-q");
  if (ibWrap) {
    var allIssues = [];
    function renderIssues(items) {
      if (!items.length) {
        ibWrap.innerHTML = "<p class='trb-empty'>مسئله ای با این کلیدواژه یافت نشد.</p>";
        return;
      }
      ibWrap.innerHTML = items.map(function (it) {
        var link = it.mapped_article_slug
          ? "<a class='trb-issue-link' href='" + it.mapped_article_slug + "'>مطالعه راهنما: " + (it.mapped_article_title || "مشاهده") + " ←</a>"
          : "";
        return "<article class='trb-issue-card'><small>" + it.salon + "</small><h3>" + it.title + "</h3><p>" + it.short_answer + "</p>" + link + "</article>";
      }).join("");
    }
    fetch("/api/public/issues")
      .then(function (r) { return r.json(); })
      .then(function (d) {
        allIssues = d.items || [];
        renderIssues(allIssues);
      })
      .catch(function () {});

    if (ibSearch) {
      ibSearch.addEventListener("input", function () {
        var nq = norm(ibSearch.value);
        if (!nq) return renderIssues(allIssues);
        renderIssues(allIssues.filter(function (it) {
          return norm(it.title + " " + it.question + " " + it.short_answer + " " + it.tags).indexOf(nq) !== -1;
        }));
      });
    }
  }
})();
