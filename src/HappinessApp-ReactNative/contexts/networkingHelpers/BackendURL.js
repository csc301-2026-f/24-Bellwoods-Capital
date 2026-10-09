import constants from "./constants"

// Connections to the backend
// In a separate file to avoid require cycles.

// Local backend url
// export default url = "http://" + constants.ipv4 + ":8000/"

export default url = "https://thrive-testing.herokuapp.com";
// export default url = "http://10.0.0.205:8000"
// This the the url link for local testing. It requires your own IPv4 address when
// running the backend locally using Docker Desktop. Be sure to add :8000 at the end
// to access your port 8000. The IPv4 address we are referring to is the one you will find when
// checking the properties of your Wifi network. 

// E.g. "http://##.##.##.##:8000"
// export const url = "";

// export const url = "https://thrive-testing-development.herokuapp.com";