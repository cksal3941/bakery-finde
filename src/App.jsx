import { useState, useEffect } from 'react'
import './App.css'
import characterImg  from './images/character.png'
import character2Img from './images/character2.png'
import character3Img from './images/character3.png'

const API_BASE = import.meta.env.VITE_BAKERY_API_BASE_URL
const API_KEY  = import.meta.env.VITE_BAKERY_API_KEY

const REGIONS = [
  { label: '전체', value: '' },
  { label: '서울', value: '서울' },
  { label: '부산', value: '부산' },
  { label: '대구', value: '대구' },
  { label: '인천', value: '인천' },
  { label: '광주', value: '광주' },
  { label: '대전', value: '대전' },
  { label: '울산', value: '울산' },
  { label: '세종', value: '세종' },
  { label: '경기', value: '경기' },
  { label: '강원', value: '강원' },
  { label: '충북', value: '충청북도' },
  { label: '충남', value: '충청남도' },
  { label: '전북', value: '전북' },
  { label: '전남', value: '전라남도' },
  { label: '경북', value: '경상북도' },
  { label: '경남', value: '경상남도' },
  { label: '제주', value: '제주' },
]

const NUM_OF_ROWS = 10
const STAMP_GOAL  = 9

// 네이버 이미지 검색 캐시 (MNG_NO → imageUrl | null)
const imageCache = {}

// 요청 큐 - 동시 요청 과부하 방지
const _queue = []
let _queueRunning = false

async function _runQueue() {
  if (_queueRunning) return
  _queueRunning = true
  try {
    while (_queue.length > 0) {
      const { name, addr, resolve } = _queue.shift()
      // 지번주소에서 동/읍/면 추출 (예: "서울특별시 강남구 역삼동 ..." → "역삼동")
      const dongMatch = addr ? addr.match(/(\S+[동읍면리])\s/) : null
      const dong = dongMatch ? dongMatch[1] : (addr ? addr.split(' ')[1] || '' : '')
      const query = encodeURIComponent(`${dong} ${name} 베이커리`.trim())
      try {
        const res = await fetch(
          `/naver-api/v1/search/image?query=${query}&display=1&sort=sim`
        )
        const data = res.ok ? await res.json() : {}
        const item = data.items?.[0]
        resolve(item ? { src: item.link, fallback: item.thumbnail } : null)
      } catch {
        resolve(null)
      }
      await new Promise(r => setTimeout(r, 120))
    }
  } finally {
    _queueRunning = false
  }
}

function fetchNaverImage(name, addr) {
  return new Promise(resolve => {
    _queue.push({ name, addr, resolve })
    _runQueue()
  })
}

async function apiFetch({ pageNo, keyword, regionValue }) {
  const params = new URLSearchParams({
    serviceKey: API_KEY,
    pageNo,
    numOfRows: NUM_OF_ROWS,
    returnType: 'json',
    'cond[SALS_STTS_CD::EQ]':     '01',
    'cond[DTL_SALS_STTS_CD::EQ]': '01',
  })
  if (keyword.trim())  params.set('cond[BPLC_NM::LIKE]', keyword.trim())
  if (regionValue)     params.set('cond[ROAD_NM_ADDR::LIKE]', regionValue)

  const res  = await fetch(`${API_BASE}/info?${params}`)
  const data = await res.json()
  const body = data.response.body
  return { items: body.items?.item ?? [], totalCount: body.totalCount }
}

export default function App() {
  const [view, setView]             = useState('list')
  const [selected, setSelected]     = useState(null)
  const [region, setRegion]         = useState('')
  const [search, setSearch]         = useState('')
  const [inputVal, setInputVal]     = useState('')
  const [bakeries, setBakeries]     = useState([])
  const [page, setPage]             = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  const [loading, setLoading]       = useState(false)
  const [error, setError]           = useState(null)
  const [stamps, setStamps]         = useState({})

  async function load(pageNo, keyword, regionValue) {
    setLoading(true)
    setError(null)
    try {
      const { items, totalCount } = await apiFetch({ pageNo, keyword, regionValue })
      setBakeries(items)
      setTotalCount(totalCount)
    } catch {
      setError('데이터를 불러오지 못했습니다.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load(1, '', '') }, [])

  function toggleStamp(bakery) {
    setStamps(prev => {
      const next = { ...prev }
      if (next[bakery.MNG_NO]) delete next[bakery.MNG_NO]
      else next[bakery.MNG_NO] = bakery
      return next
    })
  }

  function handleSearch(e) {
    e.preventDefault()
    setSearch(inputVal)
    setPage(1)
    load(1, inputVal, region)
  }

  function handleRegion(value) {
    setRegion(value)
    setSearch('')
    setInputVal('')
    setPage(1)
    load(1, '', value)
  }

  function handlePage(next) {
    setPage(next)
    load(next, search, region)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function openDetail(bakery) {
    setSelected(bakery)
    setView('detail')
  }

  function closeDetail() {
    setSelected(null)
    setView('list')
  }

  if (view === 'detail' && selected) {
    return (
      <DetailPage
        bakery={selected}
        onBack={closeDetail}
        stamped={!!stamps[selected.MNG_NO]}
        onStamp={() => toggleStamp(selected)}
      />
    )
  }

  const totalPages  = Math.ceil(totalCount / NUM_OF_ROWS)
  const activeLabel = REGIONS.find(r => r.value === region)?.label ?? '전체'
  const stampList   = Object.values(stamps)

  return (
    <div className="app">
      <header className="header">
        <div className="header-inner">
          <img src={characterImg} alt="빵순이" className="header-character" />
          <div>
            <div className="logo">빵집 파인더</div>
            <p className="subtitle">전국 빵순이 도장깨기 지도</p>
          </div>
        </div>
      </header>

      {/* 도장판 */}
      <StampBoard stamps={stampList} goal={STAMP_GOAL} />

      <div className="search-wrap">
        <form className="search-bar" onSubmit={handleSearch}>
          <input
            type="text"
            placeholder="빵집 이름 검색..."
            value={inputVal}
            onChange={e => setInputVal(e.target.value)}
          />
          <button type="submit">🔍</button>
        </form>
      </div>

      <div className="tab-wrap">
        <div className="tab-bar">
          {REGIONS.map(r => (
            <button
              key={r.label}
              className={`tab-btn ${region === r.value ? 'active' : ''}`}
              onClick={() => handleRegion(r.value)}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      <main className="main">
        {totalCount > 0 && !loading && (
          <p className="count-text">
            <strong>{activeLabel}</strong> 제과점 <strong>{totalCount.toLocaleString()}</strong>개
          </p>
        )}

        {error && <p className="error">{error}</p>}

        {loading ? (
          <div className="loading">
            <img src={character3Img} alt="로딩중" className="loading-character" />
            <span>불러오는 중...</span>
          </div>
        ) : (
          <div className="grid">
            {bakeries.map(b => (
              <BakeryCard
                key={b.MNG_NO}
                bakery={b}
                stamped={!!stamps[b.MNG_NO]}
                onStamp={e => { e.stopPropagation(); toggleStamp(b) }}
                onClick={() => openDetail(b)}
              />
            ))}
          </div>
        )}

        {!loading && totalPages > 1 && (
          <Pagination page={page} totalPages={totalPages} onPage={handlePage} />
        )}
      </main>
    </div>
  )
}

/* ─── 도장판 컴포넌트 ─── */
function StampBoard({ stamps, goal }) {
  const [open, setOpen] = useState(true)
  const count    = stamps.length
  const progress = Math.min(count, goal)
  const cleared  = count > 0 && count % goal === 0

  const slots = Array.from({ length: goal }, (_, i) => stamps[i] ?? null)

  return (
    <div className="stamp-board">
      <button className="stamp-board-toggle" onClick={() => setOpen(o => !o)}>
        <span className="stamp-board-title">🔖 도장판</span>
        <span className="stamp-count-badge">{count}개 수집</span>
        <span className="stamp-toggle-icon">{open ? '▲' : '▼'}</span>
      </button>

      {open && (
        <div className="stamp-board-body">
          {cleared && (
            <div className="stamp-clear-banner">
              🎉 도장판 완성! 빵순이 마스터!
            </div>
          )}

          <div className="stamp-slots">
            {slots.map((bakery, i) => (
              <div key={i} className={`stamp-slot ${bakery ? 'filled' : ''}`}>
                {bakery ? (
                  <>
                    <img src={character2Img} alt="" className="stamp-img" />
                    <span className="stamp-name">{bakery.BPLC_NM}</span>
                  </>
                ) : (
                  <span className="stamp-empty-num">{i + 1}</span>
                )}
              </div>
            ))}
          </div>

          <div className="stamp-progress-wrap">
            <div
              className="stamp-progress-bar"
              style={{ width: `${(progress / goal) * 100}%` }}
            />
          </div>
          <p className="stamp-progress-text">{progress} / {goal}</p>
        </div>
      )}
    </div>
  )
}

/* ─── 카드 컴포넌트 ─── */
function BakeryCard({ bakery: b, stamped, onStamp, onClick }) {
  const isOpen = b.SALS_STTS_CD === '01'
  const [imgData, setImgData] = useState(imageCache[b.MNG_NO])

  useEffect(() => {
    if (b.MNG_NO in imageCache) {
      setImgData(imageCache[b.MNG_NO])
      return
    }
    let cancelled = false
    fetchNaverImage(b.BPLC_NM, b.ROAD_NM_ADDR || b.LOTNO_ADDR).then(data => {
      imageCache[b.MNG_NO] = data
      if (!cancelled) setImgData(data)
    })
    return () => { cancelled = true }
  }, [b.MNG_NO, b.BPLC_NM])

  return (
    <div className={`card ${stamped ? 'card-stamped' : ''}`} onClick={onClick}>
      <div className="card-thumb">
        {imgData ? (
          <img
            src={imgData.src}
            alt={b.BPLC_NM}
            className="thumb-img"
            onError={e => { e.currentTarget.src = imgData.fallback }}
          />
        ) : (
          <div className="thumb-placeholder">
            <img src={character3Img} alt="빵순이" className="thumb-placeholder-char" />
            <span className="thumb-placeholder-text">이미지 등록중</span>
          </div>
        )}
        <span className={`card-badge ${isOpen ? 'open' : 'closed'}`}>
          {b.SALS_STTS_NM || (isOpen ? '영업중' : '폐업')}
        </span>
        {stamped && <div className="card-stamp-mark">✓</div>}
      </div>
      <div className="card-body">
        <h3 className="card-name">{b.BPLC_NM}</h3>
        <p className="card-uptae">{b.BZSTAT_SE_NM}</p>
        <p className="card-addr">📍 {b.ROAD_NM_ADDR || b.LOTNO_ADDR || '주소 미상'}</p>
      </div>
      <button className={`card-stamp-btn ${stamped ? 'done' : ''}`} onClick={onStamp}>
        {stamped ? '✅ 도장 완료' : '🔖 도장 찍기'}
      </button>
    </div>
  )
}

/* ─── 페이지네이션 ─── */
function Pagination({ page, totalPages, onPage }) {
  const start = Math.max(1, page - 2)
  const end   = Math.min(totalPages, start + 4)
  const pages = Array.from({ length: end - start + 1 }, (_, i) => start + i)

  return (
    <div className="pagination">
      <button className="page-btn" disabled={page <= 1} onClick={() => onPage(page - 1)}>◀</button>
      {start > 1 && <><button className="page-btn" onClick={() => onPage(1)}>1</button><span className="page-ellipsis">…</span></>}
      {pages.map(p => (
        <button key={p} className={`page-btn ${p === page ? 'active' : ''}`} onClick={() => onPage(p)}>{p}</button>
      ))}
      {end < totalPages && <><span className="page-ellipsis">…</span><button className="page-btn" onClick={() => onPage(totalPages)}>{totalPages}</button></>}
      <button className="page-btn" disabled={page >= totalPages} onClick={() => onPage(page + 1)}>▶</button>
    </div>
  )
}

const FIELD_LABELS = {
  BPLC_NM:              '상호명',
  BZSTAT_SE_NM:         '업태구분',
  SNTTN_BZSTAT_NM:      '위생업태',
  SALS_STTS_NM:         '영업상태',
  DTL_SALS_STTS_NM:     '상세영업상태',
  ROAD_NM_ADDR:         '도로명주소',
  ROAD_NM_ZIP:          '도로명우편번호',
  LOTNO_ADDR:           '지번주소',
  LCTN_ZIP:             '지번우편번호',
  TELNO:                '전화번호',
  HPG:                  '홈페이지',
  LCPMT_YMD:            '인허가일자',
  CLSBIZ_YMD:           '폐업일자',
  LCTN_AREA:            '소재지면적(㎡)',
  FCLT_TOTAL_SCL:       '시설총규모(㎡)',
  BLDG_PSN_SE_NM:       '건물소유구분',
  WTRSPPL_FCLT_SE_NM:   '급수시설구분',
  MLT_UTZTN_BSNSSP_YN:  '다중이용업소여부',
  BIZPLC_SURRND_SE_NM:  '영업장주변구분',
  ML_PRCTR_CNT:         '남성종사자수',
  FML_PRCTR_CNT:        '여성종사자수',
  HDOFC_EMP_CNT:        '본사직원수',
  FCTRY_OFJB_EMP_CNT:   '공장사무직수',
  FCTRY_PRODWK_EMP_CNT: '공장생산직수',
  FCTRY_SLSPOS_EMP_CNT: '공장판매직수',
  GRD_SE_NM:            '위생등급',
  TRDTN_BSNSSP_DSGN_NO: '전통업소지정번호',
  TRDTN_BSNSSP_PRINC_FD:'전통업소주된음식',
  GRNAMT:               '보증액',
  MRNT_AMOUNT:          '월세액',
  OPN_ATMY_GRP_CD:      '개방자치단체코드',
  MNG_NO:               '관리번호',
  DAT_UPDT_SE:          '데이터갱신구분',
  DAT_UPDT_PNT:         '데이터갱신시점',
  LAST_MDFCN_PNT:       '최종수정시점',
}

/* ─── 상세 페이지 ─── */
function DetailPage({ bakery: b, onBack, stamped, onStamp }) {
  const isOpen = b.SALS_STTS_CD === '01'
  const [imgData, setImgData] = useState(imageCache[b.MNG_NO])

  useEffect(() => {
    if (b.MNG_NO in imageCache) {
      setImgData(imageCache[b.MNG_NO])
      return
    }
    fetchNaverImage(b.BPLC_NM, b.ROAD_NM_ADDR || b.LOTNO_ADDR).then(data => {
      imageCache[b.MNG_NO] = data
      setImgData(data)
    })
  }, [b.MNG_NO, b.BPLC_NM])

  return (
    <div className="detail-page">
      <div className="detail-header">
        <button className="back-btn" onClick={onBack}>← 목록으로</button>
        <button className={`detail-stamp-btn ${stamped ? 'done' : ''}`} onClick={onStamp}>
          {stamped ? '✅ 도장 완료' : '🔖 도장 찍기'}
        </button>
      </div>

      <div className="detail-thumb">
        {imgData ? (
          <img
            src={imgData.src}
            alt={b.BPLC_NM}
            className="detail-thumb-img"
            onError={e => { e.currentTarget.src = imgData.fallback }}
          />
        ) : (
          <>
            <img src={character3Img} alt="빵순이" className="detail-thumb-character" />
            <span className="detail-thumb-placeholder-text">이미지 등록중</span>
          </>
        )}
        {stamped && <div className="detail-stamp-overlay">VISITED</div>}
        <span className={`detail-badge ${isOpen ? 'open' : 'closed'}`}>
          {b.SALS_STTS_NM || (isOpen ? '영업중' : '폐업')}
        </span>
      </div>

      <div className="detail-body">
        <h1 className="detail-name">{b.BPLC_NM}</h1>
        <p className="detail-uptae">{b.BZSTAT_SE_NM}</p>
        {b.ROAD_NM_ADDR && <p className="detail-addr">📍 {b.ROAD_NM_ADDR}</p>}
        {b.TELNO && <p className="detail-tel">📞 {b.TELNO}</p>}
      </div>

      <div className="detail-section">
        <h2 className="detail-section-title">상세 정보</h2>
        <div className="detail-grid">
          {Object.entries(FIELD_LABELS).map(([key, label]) => {
            const val = b[key]
            if (!val && val !== 0) return null
            return (
              <div key={key} className="detail-row">
                <span className="detail-label">{label}</span>
                <span className="detail-value">{val}</span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
