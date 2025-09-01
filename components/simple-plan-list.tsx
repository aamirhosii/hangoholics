import type React from "react"

interface Plan {
  id: string
  name: string
  description: string
  price: number
}

interface SimplePlanListProps {
  plans: Plan[]
}

const SimplePlanList: React.FC<SimplePlanListProps> = ({ plans }) => {
  return (
    <div>
      {plans.map((plan) => (
        <div key={plan.id} style={{ border: "1px solid #ccc", padding: "10px", marginBottom: "10px" }}>
          <h3>{plan.name}</h3>
          <p>{plan.description}</p>
          <p>Price: ${plan.price}</p>
        </div>
      ))}
    </div>
  )
}

export default SimplePlanList
