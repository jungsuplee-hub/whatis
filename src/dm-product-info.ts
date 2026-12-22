type ProductInfo = {
  example: string
  help?: string
  screen?: { title: string; caption: string; page: number; image: string; pdf: string }
}

export const productInfo: Record<string, ProductInfo> = {
  "mfg": {
    "example": "조립에 필요한 부품이 빠지지 않았는지 설계 목록과 제조 목록을 대조한 뒤, 각 부품을 어느 공정에서 사용할지 정합니다.",
    "screen": {
      "title": "Easy Plan 2606 · BOM Alignment",
      "caption": "왼쪽 설계 BOM과 오른쪽 제조 BOM을 비교해 부품 배정 상태와 속성 차이를 확인합니다.",
      "page": 205,
      "image": "1FzIk-3b37sHnGfGiKO0aCvqqjfUzwYU0",
      "pdf": "1HfzGUumhZr4q_wmMsiFLk-p9DtKshfvn"
    }
  },
  "easy": {
    "example": "부품이나 설비를 선택해 이미 배정된 작업을 찾고, 해당 작업의 순서와 지침을 검토합니다.",
    "screen": {
      "title": "Easy Plan 2606 · Product BOP",
      "caption": "선택한 부품이 어느 공정에 배정됐는지 작업 트리에서 찾는 화면입니다.",
      "page": 248,
      "image": "1n3qFowYRiO646qWkGgjPy5UCZjOIi8X-",
      "pdf": "1HfzGUumhZr4q_wmMsiFLk-p9DtKshfvn"
    }
  },
  "plm": {
    "example": "설계 변경이 발생하면 이전 버전과 새 버전을 구분하고, 제조 계획에 어떤 버전의 부품을 반영할지 검토합니다.",
    "screen": {
      "title": "관련 화면 · Easy Plan 2606",
      "caption": "설계 BOM이 제조 BOM과 어떻게 연결되는지 보여주는 Easy Plan의 비교 화면입니다.",
      "page": 205,
      "image": "1FzIk-3b37sHnGfGiKO0aCvqqjfUzwYU0",
      "pdf": "1HfzGUumhZr4q_wmMsiFLk-p9DtKshfvn"
    }
  },
  "plant": {
    "example": "예를 들어 조립 설비를 한 대 더 투입했을 때 대기 시간이 줄고 완제품 수량이 늘어나는지 비교합니다.",
    "screen": {
      "title": "Plant Simulation 2606 · Statistics Report",
      "caption": "공정별 가동·대기·막힘 시간의 비율을 비교해 작업이 지연되는 지점을 찾습니다.",
      "page": 2669,
      "image": "10be_Iigy3IWPezCJHJMbqhHwICtP-wv6",
      "pdf": "1uqjAEPwPOc2EDp7mtu31LKk-8QoOnPzJ"
    }
  },
  "process": {
    "example": "로봇이 용접 지점에 도달할 수 있는지, 이동 중에 주변 설비와 부딪히는지 실제 설치 전에 검토합니다.",
    "screen": {
      "title": "Process Simulate 2606 · Study",
      "caption": "왼쪽의 객체 목록에서 설비를 찾고 3D 작업 공간에서 배치와 동작을 검토합니다.",
      "page": 56,
      "image": "1NrBdHUAmlagJ2Trp_hDLFYYzX_ns3NE7",
      "pdf": "15uYivTVq4Rn2sZSqWoBMzQ-0MrtlmaRt"
    }
  },
  "aps": {
    "example": "납기가 촉박한 주문이 들어오면 설비별 근무 시간과 이미 배정된 작업을 고려해 생산 가능한 시간대를 찾습니다.",
    "screen": {
      "title": "Opcenter APS 2606 · Primary Calendar Templates",
      "caption": "설비의 가동 가능 시간과 휴무 시간을 반복 일정으로 설정하는 화면입니다.",
      "page": 390,
      "image": "1wxrTk9JtVBAHpwlB4y_I9_5_GawVZt6y",
      "pdf": "1dn2wWdNxmeTMqVevjpuZde1Zy5Xf1qRl"
    }
  },
  "mes": {
    "example": "작업자가 생산 실적을 입력하면 관리자는 어떤 설비에서 어떤 자재로 생산했는지 확인할 수 있습니다.",
    "screen": {
      "title": "Opcenter MES 2607 · Operational View",
      "caption": "공장 배치도에서 설비를 선택해 현재 상태와 해당 상태가 지속된 시간을 확인합니다.",
      "page": 11,
      "image": "12_XcnwueMv4oRFEYiYhSKclk9NdfiaTV",
      "pdf": "1SSI3KgR_DaLa_KWGds_5qCkNn62Xb3es"
    }
  },
  "connect": {
    "example": "예를 들어 ERP의 생산 주문을 MES가 읽을 수 있는 형식으로 바꾸고, 지정된 통신 경로로 보냅니다.",
    "screen": {
      "title": "Connect MOM 2604.0001 · Kafka Adapter",
      "caption": "Kafka를 통해 메시지를 주고받을 때 사용하는 어댑터 설정 화면입니다.",
      "page": 109,
      "image": "1ELT85BrjBCMNVThInSWWuwakrVdaJKfn",
      "pdf": "1KG4yCElEnzs8cmfHhO_UsPSBokZ_wDV8"
    }
  },
  "ce": {
    "example": "조립기와 검사기의 데이터를 라인별로 모아 생산 상태와 장비 이용률을 비교할 수 있게 합니다.",
    "screen": {
      "title": "Connect Electronics 2607 · Gateway Level View",
      "caption": "선택한 기간의 라인별 상태, 성능, 이용률을 한 화면에서 확인합니다.",
      "page": 21,
      "image": "1Cr6TC8azjpiXP7kBGDY59xkFXm8JRPgd",
      "pdf": "1etQiUNLph0pzo87ZsBSzF_k7uwGW1rYY"
    }
  },
  "valor": {
    "example": "부품 목록과 기판 정보를 대조하고 조립 장비와 검사 공정에 필요한 데이터를 준비합니다.",
    "screen": {
      "title": "Process Preparation 2410 · BOM Editor",
      "caption": "부품 목록에서 열별로 값을 필터링해 필요한 부품을 찾습니다.",
      "page": 34,
      "image": "1oyAbXFFc5C5EXAp1LCvfeqVz-O8sorV-",
      "pdf": "1unKX7pAs4-8blgrpNE8KiPKkzI6uI2oX"
    }
  },
  "eda": {
    "example": "회로에 쓰이는 부품을 배치하고 배선을 설계합니다. 이 설계 정보는 제조 준비 단계에서 기판 구조와 부품 목록을 확인하는 기준이 됩니다.",
    "screen": {
      "title": "관련 화면 · Process Preparation 2410",
      "caption": "설계 이후 제조 준비 단계에서 Board Editor로 기판의 층 구성을 확인하는 예입니다.",
      "page": 64,
      "image": "1yxn2DRMpl2JLudqJ92ciafQs27z_psSH",
      "pdf": "1ESwLDxXP7qJ7LfNtsOb9PZtDDc6ygor4"
    }
  },
  "smt": {
    "example": "부품을 실장하기 전에는 납땜용 페이스트의 인쇄 상태를 확인하고, 실장 후에는 외관과 전기적 연결을 검사합니다.",
    "screen": {
      "title": "관련 화면 · Process Preparation 2410",
      "caption": "조립 작업을 준비할 때 Auto-Assembly에서 생산라인을 선택하는 화면입니다.",
      "page": 13,
      "image": "12RZjNFadjg_A8SQpOUtMcOLaRPyLNoxK",
      "pdf": "1rVp1m7gSdYJxS4KZ614pRk3QAhhzOL_O"
    }
  },
  "plc": {
    "example": "예를 들어 센서는 온도를 측정하고 PLC는 설정한 조건에 따라 설비를 제어합니다. 검사기는 제품의 측정값과 합격 여부를 제공합니다.",
    "screen": {
      "title": "관련 화면 · Connect MOM 2604.0001",
      "caption": "설비 데이터를 받는 시스템에서 OPC UA 어댑터를 설정하는 예입니다.",
      "page": 151,
      "image": "16cvTkK8jXEhTqH9PSAXYdz0CeNu1nA-y",
      "pdf": "1KG4yCElEnzs8cmfHhO_UsPSBokZ_wDV8"
    }
  },
  "gateway": {
    "example": "예를 들어 현장 작업과 설비 측정값을 연결할 때 설비에서 읽어 올 데이터와 수집 시점을 정합니다."
  },
  "erp": {
    "example": "예를 들어 고객 주문을 바탕으로 생산 수량과 필요한 자재를 정하고, 생산 완료 후에는 실제 사용량과 완성 수량을 반영합니다."
  },
  "third": {
    "example": "창고관리시스템(WMS)은 자재 입출고를, 품질관리시스템(QMS)은 검사와 부적합 처리를, 제조실행시스템(MES)은 작업 진행을 담당합니다."
  },
  "edge": {
    "example": "Industrial Edge는 현장 가까이에서 데이터를 처리하고, WinCC는 작업자가 설비 상태와 경보를 화면에서 확인하고 조작할 수 있게 합니다."
  },
  "alp": {
    "example": "예를 들어 조립 작업을 여러 작업대에 나누어 배정하고, 각 작업대에 어떤 부품과 공구가 필요한지 검토합니다.",
    "help": "1KRDIc8omD0ts8k3uOcsuKLXAv7iRtq6j"
  },
  "line": {
    "example": "생산라인을 변경하기 전에 3D 공간에 설비와 작업대를 배치해 작업 공간과 자재 이동 경로를 검토합니다."
  },
  "cad": {
    "example": "예를 들어 부품의 구멍 위치와 지름을 정하고 조립 상태를 확인합니다. 완성된 형상은 후속 가공 작업의 기준이 됩니다."
  },
  "cam": {
    "example": "예를 들어 구멍을 가공할 때 사용할 공구와 작업 순서를 정하고, 공구가 움직일 경로를 검토한 뒤 가공 프로그램을 만듭니다.",
    "help": "1iYW3LS_NI0F1qV-npDBBCRw5ykIzrkYI"
  }
}
