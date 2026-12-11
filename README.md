# ERPFrontend

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 21.2.21.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.

# AI 生成命令
アパレルERPの業務フロー：

案件
↓
見積サンプル依頼
↓
製品発注書
↓
加工指示
↓
納品予定
↓
生産報告
↓
納品実績

【Frontend Architecture】

AngularはBusiness LogicをComponentに直接書かず、
Metadata Driven Architectureを採用する。

基本構造：

API
↓
MetadataService
↓
TreeBuilderService
↓
LayoutTree
↓
LayoutRenderer
↓
Angular Components

Business Data：

API
↓
DataService
↓
ValueResolverService
↓
LayoutTreeのField
↓
Angular UI

【主要Service】

- MetadataService
- LayoutTreeBuilderService
- ValueResolverService
- RendererFactory
- ValidationEngine
- WorkflowService
- NotificationService
- DataService

【Layout構造】

LayoutDefinition
↓
LayoutNode
↓
LayoutTree

NodeType：

- ROOT
- TAB
- SECTION
- GRID
- FIELD

【LayoutNode】

以下のような構造を基本とする：

interface LayoutNode {
nodeType: NodeType;
key: string;
children?: LayoutNode[];
dataPath?: string;
fieldKey?: string;
}

【Metadata】

Layout Metadata：

- layoutKey
- version
- nodeType
- key
- parentKey
- displayOrder
- fieldKey
- dataPath
- visible
- readonly
- componentType

Field Metadata：

- fieldKey
- label
- dataType
- componentType
- required
- readonly
- visible
- formatterType
- validationRule

【重要な責務】

LayoutTreeBuilderService：

Metadata
↓
LayoutTree

だけを担当する。

Business Dataを解決しない。

ValueResolverService：

Business Data + dataPath + fieldKey
↓
表示値

だけを担当する。

LayoutTreeを構築しない。

RendererFactory：

NodeType / componentType
↓
Renderer

を決定する。

LayoutRendererComponent：

LayoutTree
↓
Angular UI

だけを担当する。

Business Logicを持たない。

【Component構造】

LayoutRendererComponent
├── TabRendererComponent
├── SectionRendererComponent
├── GridRendererComponent
└── FieldRendererComponent

FieldRendererはcomponentTypeによって、

TEXT
NUMBER
DATE
SELECT
CHECKBOX
TEXTAREA

などをRendererFactoryから選択する。

【禁止事項】

以下を絶対にしない。

1. Component内にBusiness Logicを書かない
2. MetadataをComponentにハードコードしない
3. LayoutをComponent Templateに直接大量記述しない
4. fieldKeyごとのif/elseを大量に書かない
5. dataPathをComponentにハードコードしない
6. ValueResolverでLayoutTreeを生成しない
7. TreeBuilderでBusiness Dataを解析しない
8. APIレスポンスを直接Templateに渡さない
9. Entityを直接UI Modelとして使用しない
10. 同じRendererを各画面にコピーしない

【アパレル画面例】

製品発注詳細画面：

製品発注書
├── 基本情報
│ ├── 発注番号
│ ├── 取引先
│ ├── 発注日
│ └── ステータス
│
├── 商品情報
│ └── Product Grid
│
└── 納品情報
└── Delivery Schedule Grid

加工指示詳細画面：

加工指示
├── 基本情報
│ ├── 指示番号
│ ├── 発注番号
│ ├── 工場
│ └── 指示日
│
├── Product Plan Stage
│ ├── 1st
│ ├── 2nd
│ └── 3rd
│
└── 加工明細

【TAB】

3階層TABを使用する場合、

Root
↓
TAB
↓
TAB
↓
TAB
↓
Layout

とする。

ただしLayoutTreeは、
現在選択されているTABに必要な範囲だけ構築する。

全TABのLayoutTreeを同時に構築しない。

【Data Flow】

API Response
↓
DataService
↓
Current Data Context
↓
ValueResolverService
↓
LayoutTree
↓
Renderer
↓
Angular UI

【ValueResolver】

ValueResolverServiceは、

dataPath\
fieldKey

を使用して値を取得する。

layoutKeyをValueResolverに渡さない。

passThroughKeysに依存しない。

ValueResolverの責務は、
「Business Dataから値を解決すること」に限定する。

【Validation】

Validation Metadata：

fieldKey
dataType
required
min
max
pattern
customRule

ValidationEngine：

Metadata
+
Current Data Context
↓
Validation Result

Validationは、
現在表示中のTAB / Contextを対象とする。

画面全体のData Sourceを無条件にValidationしない。

【Workflow】

AngularはWorkflowそのものを実装しない。

Spring BootのWorkflow Engineを呼び出す。

Angular：

Workflow API
↓
currentNode
↓
availableActions
↓
Button表示

例：

ORDER_APPROVED

availableActions：

- CREATE_PROCESSING_INSTRUCTION
- REJECT

Angularは、

「承認されたら加工指示を作る」

というBusiness Logicを持たない。

Backend Workflow EngineにActionを依頼する。

【API】

例：

GET /api/metadata/layouts/{layoutKey}

GET /api/purchase-orders/{id}

GET /api/workflows/{businessType}/{businessId}

POST /api/workflows/{instanceId}/actions/{actionCode}

【実装方針】

まずコードを書かない。

以下の順番で設計してください。

Step 1：
Angular Folder Structure

Step 2：
Domain Model

Step 3：
Metadata Model

Step 4：
LayoutTree Model

Step 5：
Data Flow

Step 6：
Service責務

Step 7：
Component責務

Step 8：
API Interface

Step 9：
Renderer設計

Step 10：
実装

各Stepの設計を提示し、
問題がなければ次のStepへ進む。

一度に全コードを生成しない。

既存コードが存在する場合は、
既存設計を確認してから変更する。

変更する場合は、

【変更前】
【問題】
【変更後】
【変更理由】

を説明すること。

## Step1 Angular Folder Structure

```PlainText
src/
└── app/
    ├── core/
    │   ├── api/
    │   │   ├── metadata-api.service.ts
    │   │   ├── workflow-api.service.ts
    │   │   └── notification-api.service.ts
    │   │
    │   ├── http/
    │   │   ├── api-error.interceptor.ts
    │   │   └── auth.interceptor.ts
    │   │
    │   ├── notification/
    │   │   └── notification.service.ts
    │   │
    │   └── config/
    │       └── app-config.ts
    │
    ├── metadata/
    │   ├── models/
    │   │   ├── layout-definition.model.ts
    │   │   ├── layout-node-metadata.model.ts
    │   │   ├── field-metadata.model.ts
    │   │   ├── validation-metadata.model.ts
    │   │   └── metadata-response.model.ts
    │   │
    │   ├── services/
    │   │   └── metadata.service.ts
    │   │
    │   └── store/
    │       └── metadata-cache.store.ts
    │
    ├── layout-runtime/
    │   ├── models/
    │   │   ├── layout-tree.model.ts
    │   │   ├── layout-node.model.ts
    │   │   ├── layout-context.model.ts
    │   │   └── tab-context.model.ts
    │   │
    │   ├── tree/
    │   │   └── layout-tree-builder.service.ts
    │   │
    │   ├── value/
    │   │   └── value-resolver.service.ts
    │   │
    │   ├── validation/
    │   │   ├── validation-engine.service.ts
    │   │   └── validation-result.model.ts
    │   │
    │   └── context/
    │       ├── data-context.service.ts
    │       └── layout-runtime-context.service.ts
    │
    ├── renderer/
    │   ├── factory/
    │   │   └── renderer-factory.service.ts
    │   │
    │   ├── layout/
    │   │   └── layout-renderer.component.ts
    │   │
    │   ├── tab/
    │   │   └── tab-renderer.component.ts
    │   │
    │   ├── section/
    │   │   └── section-renderer.component.ts
    │   │
    │   ├── grid/
    │   │   └── grid-renderer.component.ts
    │   │
    │   └── field/
    │       ├── field-renderer.component.ts
    │       ├── controls/
    │       │   ├── text-field.component.ts
    │       │   ├── number-field.component.ts
    │       │   ├── date-field.component.ts
    │       │   ├── select-field.component.ts
    │       │   ├── checkbox-field.component.ts
    │       │   └── textarea-field.component.ts
    │       └── registry/
    │           └── field-renderer.registry.ts
    │
    ├── workflow/
    │   ├── models/
    │   │   ├── workflow-state.model.ts
    │   │   ├── workflow-action.model.ts
    │   │   └── workflow-instance.model.ts
    │   │
    │   └── services/
    │       └── workflow.service.ts
    │
    ├── data/
    │   ├── models/
    │   │   └── data-context.model.ts
    │   │
    │   ├── services/
    │   │   └── data.service.ts
    │   │
    │   └── adapters/
    │       └── business-data-adapter.ts
    │
    ├── features/
    │   ├── purchase-order/
    │   │   ├── pages/
    │   │   │   └── purchase-order-detail.page.ts
    │   │   ├── api/
    │   │   │   └── purchase-order-api.service.ts
    │   │   ├── models/
    │   │   │   └── purchase-order.dto.ts
    │   │   └── routes.ts
    │   │
    │   ├── processing-instruction/
    │   ├── delivery-schedule/
    │   ├── production-report/
    │   └── delivery-result/
    │
    ├── shared/
    │   ├── components/
    │   ├── directives/
    │   ├── pipes/
    │   ├── utils/
    │   └── types/
    │
    ├── app.routes.ts
    └── app.config.ts
```
featuresとlayout-runtimeを明確に分離することです。
features/purchase-order は「製品発注という業務機能」の入り口ですが、ここに「発注番号をどう描画する」「Product Gridをどう生成する」といったLayout Logicは置きません。

例えば
```PlainText
        │
        ├── business data取得  
        ├── layoutKey指定
        └──  workflow context指定
                ↓
        Metadata Runtime    
                ↓
        LayoutRenderer  
```
という関係にします。

#### 1.core
 アプリケーション全体で一つだけ存在するInfrastructure領域です。

 ここには、

```PlainText
       HTTP
       Interceptor
       Application Config
       Notification
       共通API infrastructure
```
を置きます。
逆に、
```PlainText
       PurchaseOrder
       ProcessingInstruction
       LayoutNode
       FieldMetadata
```
のような業務・Metadata固有知識は置きません。

#### 2.metadata
Backendから取得するMetadataそのものを管理します。
```PlainText
       Get /api/metadata/layout/{layoutKey}
        ↓
       MetadataService
        ↓
       Metadata Model
```
ここではまだLayoutTreeを作りません。
つまり、
```PlainText
       metadata/
```
の責務は
Metadata　Definitionを取得・保持する
ところまでです。
LayoutTreeBuilderServiceをここに入れないのがポイントです。
Metadata　DefinitionとRuntime　LayoutTreeは別物だからです。


#### 3.layout-runtime
今回のArchitectureで最も重要な部分です。

```PlainText
      Metadata
        ↓
       LayoutTreeBuilder
        ↓
       LayoutTree

       Business Data
        ↓
       DataContext
        ↓
       ValueResolver
```
を担当。
このフォルダ内で責務を分割する。
```PlainText
      tree/
      value/
      validation/
      context/
```
とすることで、
```PlainText
      TreeBuilder　→　Tree構築だけ
      ValueResolver　→　値解決だけ
      ValidationEngine　→　Validationだけ
      Context　→　現在のRuntime状態だけ
```
という制約をコード構造でも強制できる。
これは特に重要だ。
例えば避けたい構造は、
```TypeScript
      LayoutTreeBuilderService{
        buildTree(metadata, purchaseOrderData){
            ...
        }
      }
```
だ。

#### 4.renderer

Angular Component群はここに集約する。

```PlainText
      LayoutRenderer
        ↓
      RendererFactory
        ↓
     TAB/ SECTION / GRID / FIDLE
```
ここではBusiness　Entityを知らない。
つまりRendererから、

```PlainText
      PurchaseOrder
      ProcessingInstruction
      ProductReport
```
という名前が見えてはいけない。
Rendererが知るものは、

```PlainText
      LayoutNode
      Field Metadata
      Runtime Context
      Control Value
```
だけだ。
理想的には、

```PlainText
    　PurchaseOrder画面

    　LayoutRenderer
        ↓
      FieldRenderer
        ↓
     　TEXT

    　ProcessingInstruction画面

        LayoutRenderer
        ↓
      　FieldRenderer
        ↓
     　TEXT

```
と、完全に同じRendererを使います。

#### 5.workflow
WorkflowはUI Runtimeとは独立させます。
Angular側では、

```PlainText
      GET Workflow State
        ↓
        CurrentNode
        availableActions
        ↓
        Button Renderer
```
までだ。
例えば、

```PlainText
    ORDER_APPROVED
```
をAngularが見ても、

```TypeScript
      if (status === 'ORDER_APPROVED'){
        createProcessingInstruction();
      }
```
とはしません。
保持するのは
```PlainText
      CurrentNode
      availableActions
      workflowInstaceID
```
です。
ユーザーがActionを実行すると、
```PlainText
      POST
      /api/workflow/{instanceId}/actions/{actionCode}
```
を呼びだけにします。


#### 6.data
Business　Data取得とRuntime　Contextへの変換を担当する。

ここで大事なのは、
Backend Entity ≠ Angular UI Model
とすることです。
例えば、Backendから
```PlainText
      PurchaseOrderResponse
```
を受け取っても、そのまま、
```HTML
      {{purchaseOrder.customer.name}}
```
とはしません。
データは、
```PlainText
      API　Response
      ↓
      DataService
      ↓
      Data　Context
      ↓
      ValueResolver
      ↓
      Field
```
と流します。
これによりRendererからBusiness　Entity依存を除去できる。

#### 7.features
ここには画面単位の「Composition Root」を置きます。
例えば、
```PlainText
    features/
      └── purchase-order/
            └──pages/
        　       └──purchase-order-detail.page.ts
```
ですが、このPage Componentは、薄くします。
責務は、
```PlainText
      route parameter を取得
      ↓
      LayoutKeyを決定
      ↓
      businessIdを決定
      ↓
      Metadata/Data/Workflowをロード
      ↓
      LayoutRendererにContextを渡す
```
程度だ。
テンプレートも概念的には、

```PlainText
      <app-layout-renderer .../>
```
が中心になる。
製品発注画面だからといって、
```PlainText
    発注番号
    取引先
    発注日
    Product Grid
    Delivery Grid
```
を直接Templateに記述しない。
3階層Tabへの対応
Folder Structionとして、TABロード状態は、

```PlainText
    layout-runtime/
      └── context/
            └── layout-runtime-context.service.ts
```
重要なのは、
```PlainText
    Root
     ├─ TabA
     │   ├─ Tab A-1
     │        ├─ Tab A-1-1
     │        └─  Tab A-1-2
     └─ Tab B
```
というMetadataが存在していても、最初から全NodeをRuntime Treeにしないことです。
例えば現在、

```PlainText
    Tab A
     → Tab A-1
     → Tab A-1-2
```
が選択されているなら、
```PlainText
      ROOT
      ↓
      TAB　A
       ↓
      TAB　A-1
       ↓
      TAB　A-1-2
       ↓
       SECTION/GRID/FIDLE

```
だけをRuntime　LayoutTreeとして構築する。
従って、
Metadata　Definition　Tree
と
Current　Runtime　LayoutTree
は同一オブジェクトにしません。
これは今回のArchitectureで重要な設計判断です。

#### Dependency方向
依存方向は次のように制限することを推奨します。
```PlainText
      features
       ↓
       metadata
       data
       workflow
       layout-runtime
        ↓
        renderer
        ↓
        shared
```

#### 現時点でのArchitecture境界
Step1　終了時点では、以下の境界を固定するのがよいです。
```PlainText
Backend REST
      │
      ├──────────────┐
      ↓              ↓
 Metadata         Business Data
      ↓              ↓
MetadataService   DataService
      ↓              ↓
LayoutTreeBuilder DataContext
      ↓              ↓
   LayoutTree    ValueResolver
       \             /
        \           /
         ↓         ↓
        Layout Runtime
              ↓
       RendererFactory
              ↓
       LayoutRenderer
              ↓
          Angular UI
```
## Step2 Domain Model

Frontend内部では、次のようなモデル境界を持たせます。
```PlainText
    Spring Boot Domain
      ↓
    REST API
      ↓
    API DTO
      ↓
    Data Adapter/DataService
      ↓
    Data Context
      ↓
    ValueResolverService
      ↓
    UI Runtime Model
      ↓
    Renderer
    
```

各Featureは次の統一構造にします。

Route ID
  ↓
PurchaseOrderApiService
  ↓
PurchaseOrderAdapter
  ↓
DataService / DataContext
  ↓
MetadataService
  ↓
LayoutTreeBuilderService
  ↓
WorkflowService
  ↓
Page Componentへ画面状態を提供