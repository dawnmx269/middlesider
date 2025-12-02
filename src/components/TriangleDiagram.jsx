import { useMemo } from "react"

const TriangleDiagram = ({ results = [] }) => {
  // 삼각형의 중심점과 크기
  const size = 500
  const centerX = size / 2
  const centerY = size / 2
  const triangleHeight = size * 0.8
  const triangleWidth = size * 0.9

  // 각 구역의 좌표 계산 (삼각형의 세 꼭짓점)
  const insiderPoint = { x: centerX, y: centerY - triangleHeight / 2 } // 상단
  const outsiderPoint = { x: centerX - triangleWidth / 2, y: centerY + triangleHeight / 2 } // 좌하단
  const middlesiderPoint = { x: centerX + triangleWidth / 2, y: centerY + triangleHeight / 2 } // 우하단

  // 결과를 타입별로 그룹화
  const groupedResults = useMemo(() => {
    const grouped = {
      insider: [],
      outsider: [],
      middlesider: []
    }
    
    results.forEach((result) => {
      if (result.type && grouped.hasOwnProperty(result.type)) {
        grouped[result.type].push(result)
      }
    })
    
    return grouped
  }, [results])

  // 타입별로 랜덤 위치 생성 (결과의 ID를 시드로 사용)
  const generateRandomPoint = (type, index, total, seed) => {
    // 시드를 사용해서 결정론적인 랜덤 생성
    const random1 = (seed + index * 7919) % 10000 / 10000
    const random2 = ((seed + index * 4243) * 7919) % 10000 / 10000
    const random3 = ((seed + index * 1237) * 4243) % 10000 / 10000
    
    if (type === "insider") {
      // 상단 영역 (원형 영역)
      const radius = triangleWidth * 0.3
      const angle = random1 * Math.PI * 2
      const r = Math.sqrt(random2) * radius
      return {
        x: insiderPoint.x + r * Math.cos(angle),
        y: insiderPoint.y + r * Math.sin(angle)
      }
    } else if (type === "outsider") {
      // 좌하단 영역 (삼각형 영역)
      // 삼각형 영역을 위한 좌표 변환
      const v1x = outsiderPoint.x - centerX
      const v1y = outsiderPoint.y - centerY
      const v2x = insiderPoint.x - centerX
      const v2y = insiderPoint.y - centerY
      const v3x = centerX - centerX
      const v3y = centerY - centerY
      
      // barycentric coordinates 사용
      const u = random1
      const v = random2 * (1 - u)
      const w = 1 - u - v
      
      const x = centerX + u * v1x + v * v2x + w * v3x
      const y = centerY + u * v1y + v * v2y + w * v3y
      
      // 중심에서 약간 확산
      const spread = random3 * 0.3
      return {
        x: outsiderPoint.x + (x - outsiderPoint.x) * (1 + spread),
        y: outsiderPoint.y + (y - outsiderPoint.y) * (1 + spread)
      }
    } else if (type === "middlesider") {
      // 우하단 영역 (삼각형 영역)
      // 삼각형 영역을 위한 좌표 변환
      const v1x = middlesiderPoint.x - centerX
      const v1y = middlesiderPoint.y - centerY
      const v2x = insiderPoint.x - centerX
      const v2y = insiderPoint.y - centerY
      const v3x = centerX - centerX
      const v3y = centerY - centerY
      
      // barycentric coordinates 사용
      const u = random1
      const v = random2 * (1 - u)
      const w = 1 - u - v
      
      const x = centerX + u * v1x + v * v2x + w * v3x
      const y = centerY + u * v1y + v * v2y + w * v3y
      
      // 중심에서 약간 확산
      const spread = random3 * 0.3
      return {
        x: middlesiderPoint.x + (x - middlesiderPoint.x) * (1 + spread),
        y: middlesiderPoint.y + (y - middlesiderPoint.y) * (1 + spread)
      }
    }
    
    return { x: centerX, y: centerY }
  }

  // 각 결과에 대한 점 생성
  const dots = useMemo(() => {
    const allDots = []
    
    Object.keys(groupedResults).forEach((type) => {
      groupedResults[type].forEach((result, index) => {
        const seed = result.id ? result.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) : index
        const point = generateRandomPoint(type, index, groupedResults[type].length, seed)
        
        allDots.push({
          id: result.id || `${type}-${index}`,
          type: type,
          x: point.x,
          y: point.y
        })
      })
    })
    
    return allDots
  }, [groupedResults])

  return (
    <div className="triangle-diagram-container">
      <svg 
        width={size} 
        height={size} 
        viewBox={`0 0 ${size} ${size}`}
        className="triangle-diagram-svg"
      >
        {/* 배경 원 */}
        <circle
          cx={centerX}
          cy={centerY}
          r={size * 0.48}
          fill="#f9fafb"
          stroke="#e5e7eb"
          strokeWidth="2"
        />

        {/* 삼각형 구분선 */}
        <line
          x1={insiderPoint.x}
          y1={insiderPoint.y}
          x2={outsiderPoint.x}
          y2={outsiderPoint.y}
          stroke="#e5e7eb"
          strokeWidth="2"
        />
        <line
          x1={insiderPoint.x}
          y1={insiderPoint.y}
          x2={middlesiderPoint.x}
          y2={middlesiderPoint.y}
          stroke="#e5e7eb"
          strokeWidth="2"
        />
        <line
          x1={outsiderPoint.x}
          y1={outsiderPoint.y}
          x2={middlesiderPoint.x}
          y2={middlesiderPoint.y}
          stroke="#e5e7eb"
          strokeWidth="2"
        />

        {/* 라벨 */}
        <text
          x={insiderPoint.x}
          y={insiderPoint.y - 20}
          textAnchor="middle"
          className="diagram-label-insider"
          fontSize="14"
          fontWeight="700"
        >
          인-사이더
        </text>
        <text
          x={outsiderPoint.x}
          y={outsiderPoint.y + 25}
          textAnchor="middle"
          className="diagram-label-outsider"
          fontSize="14"
          fontWeight="700"
        >
          아웃-사이더
        </text>
        <text
          x={middlesiderPoint.x}
          y={middlesiderPoint.y + 25}
          textAnchor="middle"
          className="diagram-label-middlesider"
          fontSize="14"
          fontWeight="700"
        >
          미들-사이더
        </text>

        {/* 결과 점들 */}
        {dots.map((dot) => (
          <circle
            key={dot.id}
            cx={dot.x}
            cy={dot.y}
            r="4"
            className={`result-dot result-dot-${dot.type}`}
            opacity="0.7"
            style={{
              animation: "fadeInDot 0.5s ease-in"
            }}
          />
        ))}
      </svg>
    </div>
  )
}

export default TriangleDiagram

