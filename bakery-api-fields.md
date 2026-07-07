# 행정안전부_식품_제과점영업 조회서비스 API 필드 정리

- **Endpoint:** `https://apis.data.go.kr/1741000/bakeries/info`
- **인증 파라미터:** `serviceKey`
- **총 데이터:** 전국 제과점 약 69,167개

---

## 요청 파라미터

| 파라미터 | 필수 | 타입 | 설명 | 예시 |
|---|---|---|---|---|
| `serviceKey` | ✅ 필수 | String | 공공데이터포털 인증키 | `2a59db7f...` |
| `pageNo` | ✅ 필수 | String | 페이지 번호 | `1` |
| `numOfRows` | ✅ 필수 | String | 한 페이지 결과 수 (max: 100) | `10` |
| `returnType` | 선택 | String | 응답 형식 | `json` / `xml` |
| `cond[LCPMT_YMD::GTE]` | 선택 | String | 인허가일자 이상 (YYYYMMDD) | `20240101` |
| `cond[LCPMT_YMD::LT]` | 선택 | String | 인허가일자 미만 (YYYYMMDD) | `20241231` |
| `cond[SALS_STTS_CD::EQ]` | 선택 | String | 영업상태코드 일치 | `01` (영업중) |
| `cond[BPLC_NM::LIKE]` | 선택 | String | 사업장명 포함 검색 | `파리바게트` |
| `cond[ROAD_NM_ADDR::LIKE]` | 선택 | String | 도로명주소 포함 검색 | `서울` |
| `cond[DAT_UPDT_PNT::GTE]` | 선택 | String | 데이터갱신시점 이상 (YYYYMMDDHHMMSS) | `20240101000000` |
| `cond[DAT_UPDT_PNT::LT]` | 선택 | String | 데이터갱신시점 미만 (YYYYMMDDHHMMSS) | `20241231235959` |
| `cond[OPN_ATMY_GRP_CD::EQ]` | 선택 | String | 개방자치단체코드 일치 | `1100000` |

---

## 응답 구조

```json
{
  "response": {
    "header": {
      "resultCode": "0",
      "resultMsg": "정상"
    },
    "body": {
      "dataType": "JSON",
      "pageNo": 1,
      "numOfRows": 10,
      "totalCount": 69167,
      "items": {
        "item": [ { ...빵집 데이터... } ]
      }
    }
  }
}
```

---

## 응답 item 필드 전체 목록

### 식별 정보

| 필드명 | 타입 | 설명 | 예시 |
|---|---|---|---|
| `MNG_NO` | String | 관리번호 (고유 ID) | `5770000-121-2026-00036` |
| `OPN_ATMY_GRP_CD` | String | 개방자치단체코드 | `5530000` |

### 가게 기본 정보

| 필드명 | 타입 | 설명 | 예시 |
|---|---|---|---|
| `BPLC_NM` | String | 사업장명 (상호명) | `파리바게뜨 강남점` |
| `BZSTAT_SE_NM` | String | 업태구분명 | `제과점영업` |
| `SNTTN_BZSTAT_NM` | String | 위생업태명 | `제과점영업` |
| `TELNO` | String | 전화번호 | `042-861-0284` |
| `HPG` | String | 홈페이지 URL | `https://...` |

### 영업 상태

| 필드명 | 타입 | 설명 | 예시 |
|---|---|---|---|
| `SALS_STTS_CD` | String | 영업상태코드 | `01`=영업, `02`=폐업 |
| `SALS_STTS_NM` | String | 영업상태명 | `영업/정상`, `폐업` |
| `DTL_SALS_STTS_CD` | String | 상세영업상태코드 | `01` |
| `DTL_SALS_STTS_NM` | String | 상세영업상태명 | `영업`, `휴업` |
| `LCPMT_YMD` | String | 인허가일자 | `2018-09-03` |
| `CLSBIZ_YMD` | String | 폐업일자 (영업중이면 공백) | `20231201` |

### 주소 정보

| 필드명 | 타입 | 설명 | 예시 |
|---|---|---|---|
| `ROAD_NM_ADDR` | String | 도로명주소 | `대전광역시 유성구 신성남로 49` |
| `ROAD_NM_ZIP` | String | 도로명 우편번호 | `18478` |
| `LOTNO_ADDR` | String | 지번주소 | `대전광역시 유성구 신성동 123` |
| `LCTN_ZIP` | String | 지번 우편번호 | `745-885` |

### 위치 좌표

| 필드명 | 타입 | 설명 | 비고 |
|---|---|---|---|
| `CRD_INFO_X` | String | 경도 (Longitude) | 빈값 많음 |
| `CRD_INFO_Y` | String | 위도 (Latitude) | 빈값 많음 |

### 시설 정보

| 필드명 | 타입 | 설명 | 예시 |
|---|---|---|---|
| `LCTN_AREA` | String | 소재지 면적 (㎡) | `41.96` |
| `FCLT_TOTAL_SCL` | String | 시설 총규모 (㎡) | `3.3` |
| `BLDG_PSN_SE_NM` | String | 건물소유구분 | `자가`, `임차` |
| `WTRSPPL_FCLT_SE_NM` | String | 급수시설구분 | `상수도전용` |
| `MLT_UTZTN_BSNSSP_YN` | String | 다중이용업소 여부 | `Y` / `N` |
| `BIZPLC_SURRND_SE_NM` | String | 영업장 주변 구분 | `주택가`, `상업지역` |

### 직원 정보

| 필드명 | 타입 | 설명 |
|---|---|---|
| `ML_PRCTR_CNT` | String | 남성 종사자 수 |
| `FML_PRCTR_CNT` | String | 여성 종사자 수 |
| `HDOFC_EMP_CNT` | String | 본사 직원 수 |
| `FCTRY_OFJB_EMP_CNT` | String | 공장 사무직 직원 수 |
| `FCTRY_PRODWK_EMP_CNT` | String | 공장 생산직 직원 수 |
| `FCTRY_SLSPOS_EMP_CNT` | String | 공장 판매직 직원 수 |

### 재무 / 기타

| 필드명 | 타입 | 설명 |
|---|---|---|
| `GRNAMT` | String | 보증액 |
| `MRNT_AMOUNT` | String | 월세액 |
| `GRD_SE_NM` | String | 위생 등급 구분명 |
| `TRDTN_BSNSSP_DSGN_NO` | String | 전통업소 지정번호 |
| `TRDTN_BSNSSP_PRINC_FD` | String | 전통업소 주된 음식 |

### 데이터 메타

| 필드명 | 타입 | 설명 | 예시 |
|---|---|---|---|
| `DAT_UPDT_SE` | String | 데이터 갱신 구분 | `I`=신규, `U`=수정, `D`=삭제 |
| `DAT_UPDT_PNT` | String | 데이터 갱신 시점 | `2026-07-04 21:46:10` |
| `LAST_MDFCN_PNT` | String | 최종 수정 시점 | `2026-07-03 14:24:19` |

---

> 총 38개 필드 / 출처: 행정안전부 공공데이터포털 (publicDataPk: 15155252)
