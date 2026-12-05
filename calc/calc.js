// Логика расчёта цены для калькулятора студии Arvis.
// Работает в браузере (window.ArvisCalc) и в Node (module.exports) для тестов.
(function (root) {
  'use strict';

  var SERVICES = [
    { id: 'cafe', label: 'Сайт для кафе або місцевого бізнесу', price: 2000 },
    { id: 'landing', label: 'Лендинг', price: 4000 },
    { id: 'company', label: 'Сайт компанії до 5 сторінок', price: 9000 },
    { id: 'shop', label: 'Інтернет-магазин', price: 20000 },
    { id: 'bot_requests', label: 'Telegram-бот для заявок або запису', price: 2500 },
    { id: 'bot_pay', label: 'Бот з оплатою, CRM і адмінкою', price: 7000 },
    { id: 'mini_app', label: 'Telegram Mini App', price: 15000 },
    { id: 'ai_helper', label: 'ШІ-помічник 24/7', price: 6000 },
    { id: 'automation', label: 'Автоматизація рутини', price: 4000 },
    { id: 'logo', label: 'Логотип', price: 1500 },
    { id: 'identity', label: 'Фірмовий стиль', price: 5000 }
  ];

  function getService(id) {
    for (var i = 0; i < SERVICES.length; i++) {
      if (SERVICES[i].id === id) {
        return SERVICES[i];
      }
    }
    return null;
  }

  function calculateTotal(selectedIds) {
    var ids = selectedIds || [];
    var total = 0;
    for (var i = 0; i < ids.length; i++) {
      var service = getService(ids[i]);
      if (service) {
        total += service.price;
      }
    }
    return total;
  }

  function formatPrice(total) {
    var value = Math.max(0, Math.round(total));
    var spaced = String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    return 'від ' + spaced + ' грн';
  }

  function buildMessage(selectedIds) {
    var ids = selectedIds || [];
    var lines = ['Заявка з калькулятора Arvis:'];
    for (var i = 0; i < ids.length; i++) {
      var service = getService(ids[i]);
      if (service) {
        lines.push('— ' + service.label + ' (' + formatPrice(service.price) + ')');
      }
    }
    lines.push('Разом: ' + formatPrice(calculateTotal(ids)));
    return lines.join('\n');
  }

  var api = {
    SERVICES: SERVICES,
    getService: getService,
    calculateTotal: calculateTotal,
    formatPrice: formatPrice,
    buildMessage: buildMessage
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.ArvisCalc = api;
  }
})(typeof window !== 'undefined' ? window : null);
