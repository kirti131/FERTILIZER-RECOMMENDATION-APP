import React, { useState } from 'react';

function Mid() {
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

  const [recommendedFertilizer, setRecommendedFertilizer] = useState(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setRecommendedFertilizer(null);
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
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Unable to get a recommendation.');
      }
      setRecommendedFertilizer(data.recommendation);
    } catch (error) {
      setError(error.message || 'Unable to connect to the server.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-green-100 py-10">
      <div className="max-w-screen-xl mx-auto px-4 flex flex-col md:flex-row items-center justify-between">
        {/* Left - Plant Image */}
        <div className="w-full md:w-1/2 mb-8 md:mb-0 flex justify-center">
          <img
            src="https://img.freepik.com/free-vector/vector-small-green-sprout-soil-with-bokeh-background_1284-48013.jpg?t=st=1743895885~exp=1743899485~hmac=4211b67369deef9fa55e1a93c9374deb39b0c13b0f2a5e227788b216a1ead9ad&w=826"
            alt="Plant"
            className="rounded-lg shadow-md w-full max-w-md"
          />
        </div>

        {/* Right - Input Form */}
        <div className="w-full md:w-1/2 bg-white p-6 rounded-lg shadow-md">
          <h2 className="text-2xl font-bold text-green-800 mb-6 text-center">Enter Crop Details</h2>

          <form className="space-y-4" onSubmit={handleSubmit}>
            <input
              type="number"
              name="temperature"
              placeholder="Temperature (C)"
              min="0"
              max="60"
              value={formData.temperature}
              onChange={handleChange}
              className="input input-bordered w-full"
              required
            />

            <input
              type="number"
              name="humidity"
              placeholder="Humidity (%)"
              min="0"
              max="100"
              value={formData.humidity}
              onChange={handleChange}
              className="input input-bordered w-full"
              required
            />

            <input
              type="number"
              name="moisture"
              placeholder="Moisture (%)"
              min="0"
              max="100"
              value={formData.moisture}
              onChange={handleChange}
              className="input input-bordered w-full"
              required
            />

            <select
              name="soilType"
              value={formData.soilType}
              onChange={handleChange}
              className="select select-bordered w-full"
              required
            >
              <option value="" disabled>Select Soil Type</option>
              <option>Black</option>
              <option>Clayey</option>
              <option>Sandy</option>
              <option>Loamy</option>
              <option>Red</option>
            </select>

            <select
              name="cropType"
              value={formData.cropType}
              onChange={handleChange}
              className="select select-bordered w-full"
              required
            >
              <option value="" disabled>Select Crop Type</option>
              <option>Wheat</option>
              <option>Paddy</option>
              <option>Maize</option>
              <option>Barley</option>
              <option>Cotton</option>
              <option>Ground Nuts</option>
              <option>Millets</option>
              <option>Oil seeds</option>
              <option>Pulses</option>
              <option>Sugarcane</option>
              <option>Tobacco</option>
            </select>

            <input
              type="number"
              name="nitrogen"
              placeholder="Nitrogen"
              min="0"
              max="300"
              value={formData.nitrogen}
              onChange={handleChange}
              className="input input-bordered w-full"
              required
            />

            <input
              type="number"
              name="potassium"
              placeholder="Potassium"
              min="0"
              max="300"
              value={formData.potassium}
              onChange={handleChange}
              className="input input-bordered w-full"
              required
            />

            <input
              type="number"
              name="phosphorous"
              placeholder="Phosphorous"
              min="0"
              max="300"
              value={formData.phosphorous}
              onChange={handleChange}
              className="input input-bordered w-full"
              required
            />

            <input
              type="text"
              name="zipCode"
              placeholder="Zip Code"
              value={formData.zipCode}
              onChange={handleChange}
              className="input input-bordered w-full"
              required
            />

            <button type="submit" className="btn bg-green-600 hover:bg-green-700 text-white w-full">
              {isLoading ? 'Finding recommendation...' : 'Submit'}
            </button>
          </form>

          {error && (
            <div className="mt-6 p-4 bg-red-100 text-red-700 rounded-lg text-center" role="alert">
              {error}
            </div>
          )}

          {recommendedFertilizer && (
            <div className="mt-6 p-4 bg-green-200 rounded-lg shadow-inner text-center">
              <h3 className="text-xl font-bold text-green-800">Recommended Fertilizer:</h3>
              <p className="text-green-700 text-lg mt-2">{recommendedFertilizer}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Mid;









