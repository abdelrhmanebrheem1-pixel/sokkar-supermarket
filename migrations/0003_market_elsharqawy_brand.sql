-- Rename existing store branding without changing products, orders, or customer data.
INSERT INTO settings (key, value, updated_at)
VALUES ('brand', '{"name":"ماركت الشرقاوي","tagline":"كل احتياجات بيتك في مكان واحد","description":"تسوّق احتياجاتك اليومية من البقالة والألبان والمجمدات والمشروبات والمنظفات وأكثر، بسهولة وسرعة.","logo":null,"favicon":null}', strftime('%Y-%m-%dT%H:%M:%SZ','now'))
ON CONFLICT(key) DO UPDATE SET
  value = json_set(settings.value,
    '$.name', 'ماركت الشرقاوي',
    '$.tagline', 'كل احتياجات بيتك في مكان واحد',
    '$.description', 'تسوّق احتياجاتك اليومية من البقالة والألبان والمجمدات والمشروبات والمنظفات وأكثر، بسهولة وسرعة.'),
  updated_at = strftime('%Y-%m-%dT%H:%M:%SZ','now');

UPDATE settings
SET value = json_set(value, '$.sections[1].title', 'اختيارات الشرقاوي'),
    updated_at = strftime('%Y-%m-%dT%H:%M:%SZ','now')
WHERE key = 'home' AND json_type(value, '$.sections[1]') IS NOT NULL;
