import React, { useState } from 'react';

const FertilizerForm = () => {
  const [formData, setFormData] = useState({
    temperature: '',
    humidity: '',
    moisture: '',
    soilType: '',
    cropType: '',
    nitrogen: '',
    potassium: '',
    phosphorous: '',
    zipCode: '',
  });

  const [result, setResult] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setResult('');
    setIsLoading(true);

    try {
      const apiUrl = import.meta.env.VITE_API_URL || '';
      const token = localStorage.getItem('fertilizer_auth_token');
      if (!token) {
        throw new Error('Please log in before requesting a recommendation.');
      }
      const response = await fetch(`${apiUrl}/recommend`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Unable to get a recommendation.');
      }
      setResult(data.recommendation);
    } catch (error) {
      setError(error.message || 'Unable to connect to the server.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div>
      <h2>Fertilizer Recommendation</h2>
      <form onSubmit={handleSubmit}>
        <input type="number" name="temperature" placeholder="Temperature (C)" min="0" max="60" value={formData.temperature} onChange={handleChange} required /><br/>
        <input type="number" name="humidity" placeholder="Humidity (%)" min="0" max="100" value={formData.humidity} onChange={handleChange} required /><br/>
        <input type="number" name="moisture" placeholder="Moisture (%)" min="0" max="100" value={formData.moisture} onChange={handleChange} required /><br/>
        <select name="soilType" value={formData.soilType} onChange={handleChange} required>
          <option value="" disabled>Select Soil Type</option>
          <option>Black</option>
          <option>Clayey</option>
          <option>Loamy</option>
          <option>Red</option>
          <option>Sandy</option>
        </select><br/>
        <select name="cropType" value={formData.cropType} onChange={handleChange} required>
          <option value="" disabled>Select Crop Type</option>
          <option>Barley</option>
          <option>Cotton</option>
          <option>Ground Nuts</option>
          <option>Maize</option>
          <option>Millets</option>
          <option>Oil seeds</option>
          <option>Paddy</option>
          <option>Pulses</option>
          <option>Sugarcane</option>
          <option>Tobacco</option>
          <option>Wheat</option>
        </select><br/>
        <input type="number" name="nitrogen" placeholder="Nitrogen" min="0" max="300" value={formData.nitrogen} onChange={handleChange} required /><br/>
        <input type="number" name="phosphorous" placeholder="Phosphorous" min="0" max="300" value={formData.phosphorous} onChange={handleChange} required /><br/>
        <input type="number" name="potassium" placeholder="Potassium" min="0" max="300" value={formData.potassium} onChange={handleChange} required /><br/>
        <input type="text" name="zipCode" placeholder="Zip Code" value={formData.zipCode} onChange={handleChange} required /><br/>
        <button type="submit" disabled={isLoading}>{isLoading ? 'Finding recommendation...' : 'Get Recommendation'}</button>
      </form>

      {result && <p>{String(result)}</p>}
      {error && <p role="alert">{error}</p>}
    </div>
  );
};

export default FertilizerForm;
