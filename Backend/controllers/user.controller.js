import { User } from "../models/user.model.js";
import bcrypt from "bcryptjs"
import jwt from "jsonwebtoken"
import getDataUri from "../config/datauri.js";
import cloudinary from "../config/cloudinary.js";
import { Post } from "../models/post.model.js";

export const register = async (req, res) => {
    try {
        const { username, email, password } = req.body
        if (!username || !email || !password) {
            return res.status(401).json({ message: "Something is missing please check", success: false })
        }
        const user = await User.findOne({ email })
        if (user) {
            return res.status(401).json({ message: "User already exist", success: false })
        }
        const hashedPassword = await bcrypt.hash(password, 7)
        await User.create({
            username,
            email,
            password: hashedPassword
        })
        return res.status(201).json({ message: "Account create successfully", success: true })
    } catch (error) {
        console.log(error);
        res.status(500).json({ message: error.message })
    }
}

export const login = async (req, res) => {
    try {
        const { email, password } = req.body
        if (!email || !password) {
            return res.status(401).json({ message: "Something is missing, please check", success: false })
        }
        let user = await User.findOne({ email })
        if (!user) {
            return res.status(401).json({ message: "Incorrect email or password", success: false })
        }
        const isMatchPassword = await bcrypt.compare(password, user.password)
        if (!isMatchPassword) {
            return res.status(401).json({ message: "Incorrect email or password", success: false })
        }
        const token = await jwt.sign({ userId: user._id }, process.env.SECRATE_KEY, { expiresIn: '1d' })

        const populatedPost = await Promise.all(
            user.posts.map(async (postId) => {
                const post = await Post.findById(postId)
                if (post.author.equals(user._id)) {
                    return post
                }
                return null
            })
        )

        user = {
            _id: user._id,
            email: user.email,
            username: user.username,
            profilePicture: user.profilePicture,
            bio: user.bio,
            followers: user.followers,
            following: user.following,
            posts: populatedPost
        }
        return res.cookie('token', token, { httpOnly: true, sameSite: 'strict', maxAge: 1 * 24 * 60 * 60 * 1000 }).json({ message: `Welcome back ${user.username}`, user, success: true })
    } catch (error) {
        console.log(error);
        res.status(500).json({ message: error.message })
    }
}

export const logout = async (req, res) => {
    try {
        return res.cookie('token', "", { maxAge: 0 }).json({ message: "Logout successfully", success: true })
    } catch (error) {
        console.log(error);
        res.status(500).json({ message: error.message })
    }
}

export const getProfile = async (req, res) => {
    try {
        const userId = req.params.id
        let user = await User.findById(userId).select('-password')
        return res.status(200).json({ user, success: true })
    } catch (error) {
        console.log(error);
        res.status(500).json({ message: error.message })
    }
}

export const editProfile = async (req, res) => {
    try {
        const userId = req.id
        const { bio, gender } = req.body
        const profilePicture = req.file
        let cloudResponse

        if (profilePicture) {
            const fileUri = getDataUri(profilePicture)
            cloudResponse = await cloudinary.uploader.upload(fileUri)
        }

        const user = await User.findById(userId).select('-password')
        if (!user) {
            return res.status(401).json({ message: "User not found.", success: false })
        }
        if (bio) user.bio = bio
        if (gender) user.gender = gender
        if (profilePicture) user.profilePicture = cloudResponse.secure_url

        await user.save()

        return res.status(200).json({ message: "profile updated.", user, success: true })

    } catch (error) {
        console.log(error);
        res.status(500).json({ message: error.message })
    }
}

export const getSuggestedUsers = async (req, res) => {
    try {
        const suggestedUsers = await User.find({ _id: { $ne: req.id } }).select("-password")
        if (!suggestedUsers) {
            res.status(400).json({ message: "Currently do not have any user" })
        }
        return res.status(200).json({ users: suggestedUsers, success: true })
    } catch (error) {
        console.log(error);
        res.status(500).json({ message: error.message })
    }
}

export const followOrUnfollow = async (req, res) => {
    try {
        const mainUser = req.id
        const folllowUser = req.params.id
        if (mainUser === folllowUser) {
            return res.status(400).json({ message: "You can not follow your self", success: false })
        }

        const user = await User.findById(mainUser)
        const targetUser = await User.findById(folllowUser)

        if (!user || !targetUser) {
            return res.status(400).json({ message: "user not found", success: false })
        }
        const isFollowing = user.following.includes(folllowUser)
        if (isFollowing) {
            // unfollow logic
            await Promise.all([
                User.updateOne({ _id: mainUser }, { $pull: { following: folllowUser } }),
                User.updateOne({ _id: folllowUser }, { $pull: { followers: mainUser } }),
            ])
            return res.status(200).json({ message: "Unfollow successfully", success: true })
        } else {
            //follow logic
            await Promise.all([
                User.updateOne({ _id: mainUser }, { $push: { following: folllowUser } }),
                User.updateOne({ _id: folllowUser }, { $push: { followers: mainUser } }),
            ])
            return res.status(200).json({ message: "follow successfully", success: true })
        }
    } catch (error) {
        console.log(error);
        res.status(500).json({ message: error.message })
    }
}