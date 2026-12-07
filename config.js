// ============================================================================
// НАСТРОЙКИ САЙТА-ПРИГЛАШЕНИЯ НА ЮБИЛЕЙ ТАНИ (45 ЛЕТ)
// ============================================================================

window.INVITE_CONFIG = {
  // 1. ДАННЫЕ ОБЛАЧНОЙ БАЗЫ SUPABASE (вставьте свои значения из Project Settings -> API)
  // Пока здесь стоят пустые строки, сайт работает в локальном демо-режиме (в памяти браузера).
  // Как только вставите URL и ANON KEY — ответы начнут синхронизироваться между всеми телефонами!
  SUPABASE_URL: "[https://zfipvzvxgbmspjispehm.supabase.co](https://zfipvzvxgbmspjispehm.supabase.co)",
  SUPABASE_ANON_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpmaXB2enZ4Z2Jtc3BqaXNwZWhtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU5NjAxNzAsImV4cCI6MjExMTUzNjE3MH0.oEOD-KwdqC6gn3j6CtC6vEYim3pJ5hjzoTWbSpwywsQ",

  // 2. НАСТРОЙКИ КАБИНЕТА ИМЕНИННИЦЫ (/admin)
  // PIN-код для входа на страницу со списком гостей (по умолчанию 1982 — год рождения)
  ADMIN_PIN: "2116",

  // 3. ОСНОВНАЯ ИНФОРМАЦИЯ О ПРАЗДНИКЕ
  celebrantName: "Таня",
  age: 45,
  eventDateISO: "2027-01-23T15:00:00+03:00",
  eventDateDisplay: "23 января 2027 года",
  eventDayOfWeek: "Суббота",
  eventTimeDisplay: "15:00",

  // 4. МЕСТО ПРОВЕДЕНИЯ
  venueName: "Банкетный зал «Белый медведь»",
  venueFloor: "второй этаж",
  venueAddress: "Рязанская область, Шацкий муниципальный округ, с. Казачья Слобода, улица Шишкина, 125",
  yandexMapsUrl:
    "https://yandex.ru/maps/?mode=routes&rtext=~&rtt=auto&text=%D0%A0%D1%8F%D0%B7%D0%B0%D0%BD%D1%81%D0%BA%D0%B0%D1%8F%20%D0%BE%D0%B1%D0%BB%D0%B0%D1%81%D1%82%D1%8C%2C%20%D0%A8%D0%B0%D1%86%D0%BA%D0%B8%D0%B9%20%D0%BC%D1%83%D0%BD%D0%B8%D1%86%D0%B8%D0%BF%D0%B0%D0%BB%D1%8C%D0%BD%D1%8B%D0%B9%20%D0%BE%D0%BA%D1%80%D1%83%D0%B3%2C%20%D1%81.%20%D0%9A%D0%B0%D0%B7%D0%B0%D1%87%D1%8C%D1%8F%20%D0%A1%D0%BB%D0%BE%D0%B1%D0%BE%D0%B4%D0%B0%2C%20%D1%83%D0%BB%D0%B8%D1%86%D0%B0%20%D0%A8%D0%B8%D1%88%D0%BA%D0%B8%D0%BD%D0%B0%2C%20125",

  // 5. КОНТАКТ ДЛЯ СВЯЗИ
  contactPhoneDisplay: "+7 (920) 976-36-75",
  contactPhoneRaw: "+79209763675",
  telegramLink: "https://t.me/+79209763675"
};
