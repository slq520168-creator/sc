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

## 已审核商品和订单
`tools/publish-reviewed.mjs` 将实测供货目录、准许使用图片、逐规格运费和有效零售价核验后的数据转换为待发布目录；未核实或库存过期的商品不会通过。供应商成本不进入公开目录。
`src/order-service.mjs` 只接受已开放、已核实价格/库存的 SKU 及同站订单请求，持久化至独立 SC 数据库，并防止重试重复订单。默认关闭；迁移文件准备完成，必须在独立数据库绑定、合法付款和履约配置验收后才开放。当前不接受真实付款、不自动向供应商传送客户数据。

## 首页摄影来源
仅作分类与首页风格展示，非商品、库存或供货授权证明。照片经 [Pexels 免费许可](https://www.pexels.com/license/) 允许在电商网站使用并压缩为 WebP：
- 首页：[cottonbro studio](https://www.pexels.com/photo/women-wearing-lingerie-10212048/)
- 内衣：[cottonbro studio](https://www.pexels.com/photo/woman-in-satin-white-bra-6568233/)
- 内裤：[Penki ir](https://www.pexels.com/photo/underwear-on-white-surface-11010389/)
- 情趣内衣：[Pexels photo 9750391](https://www.pexels.com/photo/woman-in-red-lace-brassiere-and-panty-9750391/)
素材已存入本仓库 public/editorial.json，由现有 Worker 提供静态图像，不产生额外存储资源或外部请求。

风格精选摄影： [白色](https://www.pexels.com/photo/white-undergarments-beside-a-wooden-comb-8731350/)、[粉色](https://www.pexels.com/photo/pink-bra-beside-a-magazine-8731361/)、[日常](https://www.pexels.com/photo/woman-wearing-a-sports-bra-doing-yoga-5747913/)、[蕾丝](https://www.pexels.com/photo/photo-of-red-lace-underwear-9162886/)。
