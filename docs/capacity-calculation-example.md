# Ví dụ kiểm tra tính Tmax (Capacity Calculation)

## Input mẫu

### 1. History Dates
- `date` = 2024-12-18
- `capacityOptions` = [{ timeFrameDay: 7 }, { timeFrameDay: 14 }]
- `historyDates` = [2024-12-11, 2024-12-04]

### 2. Visit Statistics từ lịch sử (hourBlock = 9, 09:00-10:00)

Tổng hợp visits từ 2 ngày lịch sử:

| Product Service | Visit Count (tổng 2 ngày) |
|----------------|---------------------------|
| PS1 - Chỉ khám bác sĩ | 5 |
| PS2 - Khám bác sĩ + Chăm sóc da | 3 |
| PS3 - Chỉ chăm sóc da | 2 |
| **Tổng** | **10** |

**Tỉ lệ (percentage)**:
- PS1: 5/10 = 0.5 (50%)
- PS2: 3/10 = 0.3 (30%)
- PS3: 2/10 = 0.2 (20%)

### 3. Quantity (từ CategoryServiceProductServiceVisitType)

| Product Service | Doctor (titleId=1) | Nurse (titleId=2) |
|----------------|---------------------|-------------------|
| PS1 | 1 | 0 |
| PS2 | 1 | 1 |
| PS3 | 0 | 1 |

### 4. Remaining Capacity (từ schedules - consumed)

| Title | Remaining Capacity |
|-------|-------------------|
| Doctor (titleId=1) | 20 |
| Nurse (titleId=2) | 22 |

## Tính toán Tmax

### Bước 1: Tính denominator cho từng title

**Doctor (titleId=1)**:
```
denominator = quantity[PS1][doctor] * percentage[PS1] 
            + quantity[PS2][doctor] * percentage[PS2]
            + quantity[PS3][doctor] * percentage[PS3]

denominator = 1 * 0.5 + 1 * 0.3 + 0 * 0.2
            = 0.5 + 0.3 + 0
            = 0.8
```

**Nurse (titleId=2)**:
```
denominator = quantity[PS1][nurse] * percentage[PS1]
            + quantity[PS2][nurse] * percentage[PS2]
            + quantity[PS3][nurse] * percentage[PS3]

denominator = 0 * 0.5 + 1 * 0.3 + 1 * 0.2
            = 0 + 0.3 + 0.2
            = 0.5
```

### Bước 2: Tính T cho từng title

**Doctor**:
```
T[doctor] = remainingCapacity[doctor] / denominator[doctor]
          = 20 / 0.8
          = 25
```

**Nurse**:
```
T[nurse] = remainingCapacity[nurse] / denominator[nurse]
         = 22 / 0.5
         = 44
```

### Bước 3: Tmax = min của tất cả T

```
Tmax = min(T[doctor], T[nurse])
     = min(25, 44)
     = 25
```

## Kết quả mong đợi

### Output từ API:

```json
{
  "hourBlock": 9,
  "capacity": 25,  // Tmax
  "booked": 10,
  "notBooked": 5,
  "scheduled": 8,
  "productServices": [
    {
      "productServiceId": 1,
      "remainingCapacity": 15  // từ getMaxRemainingCapacityByProductService
    },
    {
      "productServiceId": 2,
      "remainingCapacity": 12
    },
    {
      "productServiceId": 3,
      "remainingCapacity": 8
    }
  ]
}
```

## Kiểm tra logic

### Test Case 1: Doctor là bottleneck
- Input: doctor=20, nurse=22
- Expected: Tmax = 25 (từ doctor)
- ✅ Đúng

### Test Case 2: Nurse là bottleneck
- Input: doctor=50, nurse=10
- Expected: Tmax = 20 (từ nurse: 10/0.5 = 20)
- ✅ Đúng

### Test Case 3: Không có percentage
- Input: productServicePercentages = []
- Expected: Tmax = 0 (vì denominator = 0)
- ✅ Đúng

### Test Case 4: Không có remaining capacity
- Input: remainingCapacityByTitle = []
- Expected: Tmax = 0 (vì không có title nào)
- ✅ Đúng

## Công thức tổng quát

Với mỗi hourBlock:
1. Lấy tỉ lệ từ lịch sử: `percentage[ps] = sumCount(ps) / sumTotalVisit`
2. Với mỗi title:
   - `denominator = sum(quantity[title][ps] * percentage[ps])` cho tất cả ps
   - `T[title] = remainingCapacity[title] / denominator`
3. `Tmax = min(T[title])` cho tất cả title

