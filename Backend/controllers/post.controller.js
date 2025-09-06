import sharp from "sharp"
import cloudinary from "../config/cloudinary.js"
import { Post } from "../models/post.model.js"
import { User } from "../models/user.model.js"
import { Comment } from "../models/comment.model.js"

export const addnewPost = async (req, res) => {
    try {
        const { caption } = req.body
        const image = req.file
        const authorId = req.id

        if (!image) return res.ststus(400).json({ message: "Image is required" })

        const imageBuffer = await sharp(image.buffer).resize({ width: 800, height: 800, fit: 'inside' }).toFormat('jpeg', { quality: 80 }).toBuffer()

        const fileUri = `data:image/jpeg,base64,${imageBuffer.toString('base64')}`
        const cloudResponse = await cloudinary.uploader.upload(fileUri)
        const post = await Post.create({
            caption,
            image: cloudResponse.secure_url,
            author: authorId
        })
        const user = await User.findById(authorId)
        if (user) {
            user.posts.push(post._id)
            await user.save()
        }

        await post.populate({ path: 'author', select: '-password' })

        return res.status(200).json({ message: 'New post added', success: true })

    } catch (error) {
        console.log(error);
        return res.status(500).json({ message: error.message })
    }
}

export const getAllPost = async (req, res) => {
    try {
        const posts = await Post.find().sort({ createdAt: -1 })
            .populate({ path: 'author', select: 'username profilePicture' })
            .populate({ path: 'comments', sort: { createdAt: -1 }, populate: { path: 'author', select: 'username profilePicture' } })
        return res.status(200).json({ posts, success: true })
    } catch (error) {
        console.log(error);
        return res.status(500).json({ message: error.message })
    }
}

export const getUserPosts = async (req, res) => {
    try {
        const authorId = req.id
        const posts = await Post.find({ author: authorId }).sort({ createdAt: -1 })
            .populate({ path: 'author', select: 'username profilePicture' })
            .populate({ path: 'comments', sort: { createdAt: -1 }, populate: { path: 'author', select: 'username profilePicture' } })
        return res.status(200).json({ posts, success: true })
    } catch (error) {
        console.log(error);
        return res.status(500).json({ message: error.message })
    }
}

export const likePost = async (req, res) => {
    try {
        const likeUserId = req.id
        const postId = req.params.id
        const post = await Post.findById(postId)

        if (!post) {
            return res.ststus(400).json({ message: 'Post not found', success: false })
        }

        //like logic
        await post.updateOne({ $addToSet: { likes: likeUserId } })
        await post.save()

        //socket.io or notification

        return res.status(200).json({ message: 'Post liked', success: true })

    } catch (error) {
        console.log(error);
        return res.status(500).json({ message: error.message })
    }
}

export const disLikePost = async (req, res) => {
    try {
        const likeUserId = req.id
        const postId = req.params.id
        const post = await Post.findById(postId)

        if (!post) {
            return res.ststus(400).json({ message: 'Post not found', success: false })
        }

        //like logic
        await post.updateOne({ $pull: { likes: likeUserId } })
        await post.save()

        //socket.io or notification

        return res.status(200).json({ message: 'Post disliked', success: true })

    } catch (error) {
        console.log(error);
        return res.status(500).json({ message: error.message })
    }
}

export const addComment = async (req, res) => {
    try {
        const postId = req.params.id
        const commentedUserId = req.id
        const { text } = req.body

        const post = await Post.findById(postId)
        if (!text) {
            return res.status(400).json({ message: "Comment is required", success: false })
        }

        const comment = await Comment.create({
            text,
            author: commentedUserId,
            post: postId
        }).populate({
            path: 'author',
            select: 'username, profilePicture'
        })

        post.comments.push(comment._id)
        await post.save()

        return res.status(200).json({ message: 'Comment Added Successfully', comment, success: true })

    } catch (error) {
        console.log(error);
        return res.status(500).json({ message: error.message })
    }
}

export const getPostComment = async (req, res) => {
    try {
        const postId = req.params.id

        const comment = await Comment.find({ post: postId }).populate('author', 'username, profilePicture')
        if (!comment) {
            return res.status(400).json({ message: 'No comment found in this post', success: false })
        }

        return res.status(200).json({ message: 'All comment', comment, success: true })
    } catch (error) {
        console.log(error);
        return res.status(500).json({ message: error.message })
    }
}

export const deletePost = async (req, res) => {
    try {
        const postId = req.params.id
        const authorId = req.id

        const post = await Post.findById(postId)
        if (!post) {
            return res.status(404).json({ message: 'Post not found', success: false })
        }

        if (post.author.toString() !== authorId) {
            return res.status(403).json({ message: 'You are not authorize', success: false })
        }

        await post.findbyIdAndDelete(postId)

        let user = await User.findById(authorId)
        user.posts = user.posts.filter(id => id.toString() !== postId)
        await user.save()

        await Comment.deleteMany({ post: postId })

        return res.status(200).json({ message: 'post delete successfully', success: true })

    } catch (error) {
        console.log(error);
        return res.status(500).json({ message: error.message })
    }
}

export const bookMarkPost = async (req, res) => {
    try {
        const postId = req.params.id
        const authorId = req.id

        const post = await Post.findById(postId)
        if (!post) {
            return res.status(404).json({ message: 'Post not found', success: false })
        }

        const user = await User.findById(authorId)
        if (user.bookmarks.includes(post._id)) {
            await user.updateOne({ $pull: { bookmarks: post._id } })
            await user.save()
            return res.status(200).json({ message: 'post unsaved', type: 'unsaved', success: true })
        } else {
            await user.updateOne({ $addToSet: { bookmarks: post._id } })
            await user.save()
            return res.status(200).json({ message: 'post saved', type: 'saved', success: true })
        }

    } catch (error) {
        console.log(error);
        return res.status(500).json({ message: error.message })
    }
}
