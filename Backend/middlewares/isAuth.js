import jwt from "jsonwebtoken"
const isAuth = async (req, res, next) => {
    try {
        const token = req.cookies.token
        if (!token) {
            return res.status(404).json({ message: 'User not authorized',success:false })
        }
        const decode = await jwt.verify(token, process.env.SECRATE_KEY)
        if (!decode) {
            return res.status(401).json({ message: 'Invalid',success:false })
        }
        req.id = decode.userId
        next()
    } catch (error) {
        console.log(error);
        res.status(500).json({ message: error.message })
    }
}

export default isAuth