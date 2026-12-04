# SC 全球优选无仓电商
联盟导购，不处理站内支付、库存或履约。发布 public/ 目录即可。商品数据 public/catalog.json 仅录入真实、获准发布的商品及推广链接，默认空目录。
本阶段实现商品目录、搜索、分类、外链与联盟披露。AI选品、自动同步、佣金统计、管理接口尚未接入。点击不等同成交，不得虚构收益或提交密钥。
本地预览：python -m http.server 8080 --directory public
测试：node --test tests/catalog.test.mjs
