import { useState } from 'react'
import Count from './count'
import { z } from "zod"

const registerSchema=z.object({
  name:z.string().min(3,"Name must have minimum of 3 letters"),
  email:z.string().email("Enter valid email"),
  password:z.string().min(8,"Password must contain at least 8 characters")
})

const Register = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
  })
  const [count, setCount] = useState(0)
  const [submittedData, setSubmittedData] = useState(null)
  const [formError, setFormError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleChange = (event) => {
    const { name, value } = event.target
    setFormData((currentData) => ({ ...currentData, [name]: value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const result = registerSchema.safeParse(formData)

    if (!result.success) {
      setFormError(result.error.issues[0]?.message ?? 'Please check the form')
      setSubmittedData(null)
      return
    }

    setFormError('')
    setIsSubmitting(true)

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(result.data),
      })
      const responseData = await response.json()

      if (!response.ok) {
        throw new Error(responseData.message || 'Registration failed. Please try again.')
      }

      setCount((currentCount) => currentCount + 1)
      setSubmittedData(responseData.user)
    } catch (error) {
      setSubmittedData(null)
      setFormError(error.message || 'Could not connect to the registration service.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div>
      <h1>Register form</h1>
      <form onSubmit={handleSubmit}>
        <label htmlFor="name">Name</label>
        <input id="name" type="text" name="name" onChange={handleChange} value={formData.name} minLength={3} required />
        <br />
        <label htmlFor="email">Email</label>
        <input id="email" type="email" name="email" onChange={handleChange} value={formData.email} required />
        <br />
        <label htmlFor="password">Password</label>
        <input id="password" type="password" name="password" onChange={handleChange} value={formData.password} minLength={8} required />
        <br />
        <button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Registering…' : 'Register'}
        </button>
      </form>
      {formError && <p role="alert">{formError}</p>}

      <Count
        value={count}
        onIncrement={() => setCount((currentCount) => currentCount + 1)}
      />

      {submittedData && (
        <section aria-live="polite" role="status">
          <h2>Registration successful</h2>
          <p>Welcome, {submittedData.name}. Your account was created for {submittedData.email}.</p>
        </section>
      )}
    </div>
  )
}

export default Register
