import { useMemo, useState, useEffect, useRef } from "react"
import diagramImg from "../assets/diagram.png"

const CircleDiagram = ({ results = [] }) => {
  const imgRef = useRef(null)
  const [loadedImageHeight, setLoadedImageHeight] = useState('auto')
  // 랜덤 색상 풀
  const RANDOM_COLORS = ["#8080ff", "#ff8080", "#80ff80"]
  
  // SVG 기본 크기 (실제 SVG의 viewBox에 맞춰 조정)
  const imageWidth = 1200
  const svgHeight = 900
  
  // 각 구역의 X 범위 (이미지 너비 기준 퍼센트)
  // 겹치는 구역: 미들(20%-80%), 인사이더(0%-40%), 아웃사이더(60%-100%)
  const insiderZone = {
    minX: imageWidth * 0.0,    // 0%
    maxX: imageWidth * 0.4,    // 40%
    centerX: imageWidth * 0.2, // 중심 (20%)
    centerY: svgHeight * 0.5
  }
  
  const middlesiderZone = {
    minX: imageWidth * 0.2,    // 20%
    maxX: imageWidth * 0.8,    // 80%
    centerX: imageWidth * 0.5, // 중심 (50%)
    centerY: svgHeight * 0.5
  }
  
  const outsiderZone = {
    minX: imageWidth * 0.6,    // 60%
    maxX: imageWidth * 1.0,    // 100%
    centerX: imageWidth * 0.8, // 중심 (80%)
    centerY: svgHeight * 0.5
  }

  // 결과를 타입별로 그룹화 (점수 기반 위치 계산을 위해 모든 결과를 사용)
  const allResults = useMemo(() => {
    const filtered = results.filter((result) => {
      // score 정보가 있거나 type 정보가 있는 결과만 사용
      const hasScore = result.score || (result.insider !== undefined || result.middlesider !== undefined || result.outsider !== undefined)
      const hasType = result.type
      const shouldInclude = hasScore || hasType
      
      if (!shouldInclude) {
        console.log(`⚠️ 결과 필터링됨 (score/type 없음):`, result)
      }
      
      return shouldInclude
    })
    
    console.log(`🔍 필터링 결과: ${results.length}개 중 ${filtered.length}개 사용`)
    return filtered
  }, [results])

  // 점수에 따라 위치 계산 (구역 기반 - 겹치는 영역 사용)
  const calculatePointFromScore = (result, seed) => {
    // 점수 추출 (result.score 객체 또는 직접 필드)
    const score = result.score || result
    const type = result.type // 명시적 타입
    
    console.log(`📊 점수 추출 - result:`, result, `score:`, score, `type:`, type)
    
    const insiderScore = score.insider || 0
    const middlesiderScore = score.middlesider || 0
    const outsiderScore = score.outsider || 0
    
    console.log(`📊 점수 값:`, { insiderScore, middlesiderScore, outsiderScore })
    
    // 타입이 명확하게 지정된 경우 해당 구역 내에서 배치
    let targetZone
    if (type === "insider") {
      targetZone = insiderZone
    } else if (type === "outsider") {
      targetZone = outsiderZone
    } else if (type === "middlesider") {
      targetZone = middlesiderZone
    } else {
      // 타입이 없으면 점수 비율로 구역 결정
      const totalScore = insiderScore + middlesiderScore + outsiderScore
      if (totalScore === 0) {
        targetZone = middlesiderZone // 기본값
      } else {
        const maxScore = Math.max(insiderScore, middlesiderScore, outsiderScore)
        if (maxScore === insiderScore) {
          targetZone = insiderZone
        } else if (maxScore === outsiderScore) {
          targetZone = outsiderZone
        } else {
          targetZone = middlesiderZone
        }
      }
    }
    
    // 결정론적인 랜덤 생성
    const random1 = (seed * 7919) % 10000 / 10000
    const random2 = ((seed * 4243) * 7919) % 10000 / 10000
    
    // 해당 구역 내에서 X 좌표 랜덤 배치
    const zoneWidth = targetZone.maxX - targetZone.minX
    const x = targetZone.minX + random1 * zoneWidth
    
    // Y 좌표는 중심 주변에서 약간의 분산
    const yOffset = (random2 - 0.5) * svgHeight * 0.3 // ±15% 범위
    const y = targetZone.centerY + yOffset
    
    console.log(`📊 최종 위치:`, { x, y, type, zone: targetZone })
    
    return {
      x: x,
      y: y
    }
  }

  // 이미지 로드 후 높이 감지
  useEffect(() => {
    if (imgRef.current) {
      const updateHeight = () => {
        if (imgRef.current) {
          const height = imgRef.current.offsetHeight
          console.log("🖼️ 이미지 높이 업데이트:", height)
          setLoadedImageHeight(height)
        }
      }
      
      // 즉시 한 번 실행 (이미 로드된 경우)
      updateHeight()
      
      if (imgRef.current.complete) {
        updateHeight()
      } else {
        imgRef.current.addEventListener('load', updateHeight)
        // resize 이벤트도 감지하여 반응형 대응
        window.addEventListener('resize', updateHeight)
        return () => {
          if (imgRef.current) {
            imgRef.current.removeEventListener('load', updateHeight)
          }
          window.removeEventListener('resize', updateHeight)
        }
      }
    }
  }, [])

  // 각 결과에 대한 점 생성 (점수 기반 위치 계산)
  const dots = useMemo(() => {
    const allDots = []
    
    console.log("🎯 CircleDiagram - results:", results.length, "개");
    console.log("🎯 CircleDiagram - results 데이터:", results);
    console.log("🎯 CircleDiagram - allResults:", allResults.length, "개");
    
    allResults.forEach((result, index) => {
      console.log(`📍 결과 ${index} 처리 중:`, result)
      
      const seed = result.id ? result.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) : index
      
      // 점수 기반 위치 계산
      const point = calculatePointFromScore(result, seed)
      console.log(`📍 결과 ${index} 위치 계산:`, { x: point.x, y: point.y })
      
      // 타입 결정 (점수가 있으면 점수 기반, 없으면 result.type 사용)
      let type = result.type
      if (!type && result.score) {
        const score = result.score
        const insiderScore = score.insider || 0
        const middlesiderScore = score.middlesider || 0
        const outsiderScore = score.outsider || 0
        const maxScore = Math.max(insiderScore, middlesiderScore, outsiderScore)
        if (maxScore === insiderScore) type = "insider"
        else if (maxScore === middlesiderScore) type = "middlesider"
        else if (maxScore === outsiderScore) type = "outsider"
        else type = "middlesider"
      }
      if (!type) type = "middlesider"
      
      // 색상을 결정론적으로 선택 (seed 기반)
      const colorIndex = seed % RANDOM_COLORS.length
      const color = RANDOM_COLORS[colorIndex]
      
      const dot = {
        id: result.id || `result-${index}`,
        type: type,
        x: point.x,
        y: point.y,
        color: color
      }
      
      console.log(`📍 생성된 dot:`, dot)
      allDots.push(dot)
    })
    
    console.log("🎯 CircleDiagram - 생성된 dots:", allDots.length, "개");
    if (allDots.length > 0) {
      console.log("🎯 첫 번째 dot 예시:", allDots[0]);
    }
    
    return allDots
  }, [allResults, results])

  return (
    <div className="circle-diagram-container">
      {/* 배경 이미지와 점들을 함께 */}
      <div style={{ position: 'relative', width: '100%', display: 'inline-block' }}>
        {/* 배경 이미지 */}
        <img 
          ref={imgRef}
          src={diagramImg} 
          alt="Diagram" 
          className="circle-diagram-image"
          style={{ width: '100%', height: 'auto', display: 'block', position: 'relative' }}
          onLoad={(e) => {
            const height = e.target.offsetHeight
            console.log("🖼️ 이미지 onLoad 이벤트 - 높이:", height)
            setLoadedImageHeight(height)
          }}
          onError={(e) => {
            console.error("이미지 로드 실패:", diagramImg)
            e.target.style.border = "2px solid red"
            e.target.style.background = "#fee"
          }}
        />
        
        {/* 점들을 그릴 SVG 오버레이 - 이미지 위에 정확히 오버레이 */}
        {loadedImageHeight !== 'auto' && (
        <svg
          className="circle-diagram-overlay"
          viewBox={`0 0 ${imageWidth} ${svgHeight}`}
          preserveAspectRatio="xMidYMid meet"
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: `${loadedImageHeight}px`,
            pointerEvents: 'none',
            zIndex: 10,
            overflow: 'visible'
          }}
          onLoad={() => {
            console.log("✅ SVG 로드 완료, dots 개수:", dots.length)
          }}
        >
          {/* 빛나는 효과를 위한 필터 정의 */}
          <defs>
            <filter id="glow-filter" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="4" result="coloredBlur"/>
              <feMerge>
                <feMergeNode in="coloredBlur"/>
                <feMergeNode in="SourceGraphic"/>
              </feMerge>
            </filter>
          </defs>
          
          {/* 결과 점들 */}
          {dots.length === 0 && (
            <text x={imageWidth / 2} y={svgHeight / 2} textAnchor="middle" fill="#999" fontSize="20">
              데이터 로딩 중... (dots: {dots.length}, allResults: {allResults.length}, results: {results.length})
            </text>
          )}
          {dots.map((dot, index) => {
            const color = dot.color || RANDOM_COLORS[0]
            const animationDelay = (index * 0.1) % 2 // 각 점마다 다른 애니메이션 시작 시간
            
            if (index === 0) {
              console.log(`🎨 첫 번째 점 렌더링: x=${dot.x}, y=${dot.y}, color=${color}`);
            }
            
            return (
              <g key={dot.id} className={`dot-group dot-${dot.type}`}>
                {/* 빛나는 효과 (외부 글로우) */}
                <circle
                  cx={dot.x}
                  cy={dot.y}
                  r="12"
                  fill={color}
                  opacity="0.3"
                >
                  <animate
                    attributeName="opacity"
                    values="0.2;0.5;0.2"
                    dur="2s"
                    repeatCount="indefinite"
                    begin={`${animationDelay}s`}
                  />
                  <animate
                    attributeName="r"
                    values="12;16;12"
                    dur="2s"
                    repeatCount="indefinite"
                    begin={`${animationDelay}s`}
                  />
                </circle>
                {/* 빛나는 효과 (중간 글로우) */}
                <circle
                  cx={dot.x}
                  cy={dot.y}
                  r="8"
                  fill={color}
                  opacity="0.5"
                  filter="url(#glow-filter)"
                >
                  <animate
                    attributeName="opacity"
                    values="0.4;0.7;0.4"
                    dur="2s"
                    repeatCount="indefinite"
                    begin={`${animationDelay}s`}
                  />
                </circle>
                {/* 메인 점 */}
                <circle
                  cx={dot.x}
                  cy={dot.y}
                  r="6"
                  fill={color}
                  opacity="0.95"
                  filter="url(#glow-filter)"
                >
                  <animate
                    attributeName="r"
                    values="6;8;6"
                    dur="2s"
                    repeatCount="indefinite"
                    begin={`${animationDelay}s`}
                  />
                  <animate
                    attributeName="opacity"
                    values="0.9;1;0.9"
                    dur="2s"
                    repeatCount="indefinite"
                    begin={`${animationDelay}s`}
                  />
                </circle>
              </g>
            )
          })}
        </svg>
        )}
      </div>
    </div>
  )
}

export default CircleDiagram
