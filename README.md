# 全球优选｜无仓内衣商城
仅内衣、内裤、情趣内衣，保留现有静态站及商品目录。现有公开目录为空，独立站收款及履约尚未启用。
## 供货接入
主选 CJdropshipping：免费 API 连接，商品与配送按单计费。备用 Matterhorn（免费数据包/REST API）以及 Greta（申领代发账户后提供数据包）。真实供应商状态见 config/suppliers.json。未授权或未验证的商品不得发布。
- CJ 账号授权： https://developers.cjdropshipping.com/en/api/start/apikey.html
- 私密环境设置 CJ_API_KEY 或 CJ_ACCESS_TOKEN，运行 `node tools/sync-cj.mjs /private/cj-review.json`；一次最多 12 件详情和库存核查，按接口限速，不在访客请求时向供应商拉取。
- 私密审核文件保留商品名、图、实际 SKU、美元供货成本和已核实库存仓库；图片使用授权、可配送地区、运费、实际零售价、售后与支付都须确认后才能上架。切勿下载/提交密钥、收货地址或私密审核目录至公开仓库。
- 后台订单应保持独立且按确认订单分批提交供应商；当前不执行自动下单、不收款、不假报库存。
## 测试
`node --test tests/*.test.mjs`。本地预览：`python -m http.server 8080 --directory public`。
